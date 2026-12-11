-- ═══════════════════════════════════════════════════════════════════════════
-- ÁREA DE ALUMNOS — esquema
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Postgres a secas. Sirve cualquier proveedor que dé un `DATABASE_URL`: Neon,
-- Supabase, RDS, un contenedor en tu máquina. Esa es la razón de no usar el SDK
-- de ningún proveedor concreto — el día que cambie el hosting de la base, esto
-- no se toca.
--
-- Para aplicarlo:  psql "$DATABASE_URL" -f db/schema.sql
-- Es idempotente: se puede volver a ejecutar sin romper nada.
--
-- ⚠️ LOS NOMBRES DE AQUÍ SIGUEN EN ESPAÑOL Y EL CÓDIGO YA NO. No es un olvido:
-- renombrar una tabla o una columna es un ALTER TABLE contra una base viva, con
-- un despliegue que hay que ordenar respecto a él. Es un trabajo aparte y
-- planificado, no el efecto secundario de ordenar el código. El único sitio del
-- proyecto donde aparecen estos nombres es `src/lib/data.ts`, que es quien
-- traduce: `alumnos.nombre` → `Student.name`, `alta_en` → `createdAt`,
-- `rol='alumno'` → `role: "student"`. De ahí para arriba, todo está en inglés.

-- ─── Alumnos ────────────────────────────────────────────────────────────────
-- El email es la identidad; la contraseña, la llave del día a día.
--
-- `clave_hash` es NULL mientras el alumno no se haya puesto contraseña, que es
-- justo lo que pasa entre que se le da de alta y abre el correo de invitación.
-- Ese nulo no es un hueco por rellenar: es un estado con significado, y lo que
-- hace que la pantalla de "ponte una contraseña" sepa cuándo tiene que salir.
--
-- ⚠️ Lo que hay aquí NO es la contraseña: es un scrypt con su sal. Ver
-- `src/lib/passwords.ts`.
CREATE TABLE IF NOT EXISTS alumnos (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Siempre en minúsculas y sin espacios: lo normaliza la aplicación antes de
  -- escribir, y el UNIQUE de abajo lo garantiza.
  email         text NOT NULL UNIQUE,
  nombre        text,
  -- 'alumno' | 'agente' | 'admin'. Los tres entran por la MISMA puerta: un
  -- agente es un alumno que además puede dar de alta, y un admin es un agente
  -- que además lo ve todo. Así el inicio de sesión es exactamente el mismo y no
  -- hay una segunda puerta que proteger.
  --
  -- Sin CHECK a propósito: la lista de roles vive en `src/lib/permissions.ts` y
  -- una restricción aquí obligaría a una migración cada vez que aparezca uno.
  -- Lo que entra en esta columna lo decide la aplicación, no el formulario.
  rol           text NOT NULL DEFAULT 'alumno',
  -- Idioma en el que se le escribe. Se hereda del alta.
  idioma        text NOT NULL DEFAULT 'es',
  -- Baja sin borrar: se conserva el progreso por si vuelve, y se conserva el
  -- rastro de que existió. Un DELETE aquí se llevaría por delante su historial.
  activo        boolean NOT NULL DEFAULT true,
  clave_hash    text,
  alta_en       timestamptz NOT NULL DEFAULT now(),
  ultimo_acceso timestamptz,
  -- ─── LA CONEXIÓN ANTERIOR ─────────────────────────────────────────────────
  -- ⚠️ HACEN FALTA LAS DOS FECHAS, Y ESTA ES LA QUE SE ENSEÑA. `ultimo_acceso`
  -- se actualiza AL ENTRAR, así que a quien acaba de entrar le diría "tu última
  -- conexión: hace un segundo", que es cierto y no sirve para nada. La que
  -- responde a "¿he entrado yo antes?" es la de antes de esta, y por eso se
  -- guarda aparte: al marcar una entrada, la anterior se corre a esta columna.
  acceso_anterior timestamptz,
  -- ─── QUIÉN LO DIO DE ALTA ─────────────────────────────────────────────────
  -- El agente que lo registró, o NULL si lo dio de alta Pedro (o si la cuenta
  -- nació de ADMIN_EMAILS).
  --
  -- Hace DOS trabajos y por eso vale la pena una columna:
  --  1. PERMISOS. Es lo que permite que un agente vea su lista y solo la suya.
  --     Sin esto, un agente o no ve nada —y entonces no puede comprobar si a su
  --     alumno le llegó el enlace— o los ve a todos, que es la lista completa de
  --     clientes en manos de alguien que no es de casa.
  --  2. COMISIONES. Es el registro de quién vendió qué. Va a hacer falta el día
  --     que haya que pagarlas, y reconstruirlo después mirando fechas es
  --     inventárselo.
  --
  -- `ON DELETE SET NULL` y no CASCADE: si algún día se borra a un agente, sus
  -- alumnos NO se borran con él. Siguen siendo alumnos que pagaron.
  alta_por      uuid REFERENCES alumnos(id) ON DELETE SET NULL
);

-- Para bases creadas antes de que existieran las contraseñas y los agentes.
-- `IF NOT EXISTS` mantiene este archivo aplicable tantas veces como haga falta.
ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS clave_hash text;
ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS alta_por uuid REFERENCES alumnos(id) ON DELETE SET NULL;
ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS acceso_anterior timestamptz;

-- La lista del panel de un agente son sus alumnos ordenados por fecha de alta.
CREATE INDEX IF NOT EXISTS alumnos_alta_por ON alumnos (alta_por, alta_en DESC);

-- ─── Tokens de acceso (enlaces mágicos) ─────────────────────────────────────
-- ⚠️ Se guarda el HASH del token, nunca el token. Quien lea esta tabla —una
-- copia de seguridad, un volcado, un empleado— no puede entrar en ninguna
-- cuenta con lo que hay aquí.
CREATE TABLE IF NOT EXISTS tokens_acceso (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alumno_id  uuid NOT NULL REFERENCES alumnos(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expira_en  timestamptz NOT NULL,
  -- De un solo uso. Se marca al consumirlo en lugar de borrarlo, para poder
  -- distinguir "este enlace ya se usó" de "este enlace nunca existió".
  usado_en   timestamptz,
  creado_en  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tokens_acceso_alumno ON tokens_acceso (alumno_id);

-- ─── Sesiones ───────────────────────────────────────────────────────────────
-- En tabla y no en un JWT firmado, a propósito: con una fila se puede cerrar
-- la sesión de alguien desde el panel. Un JWT válido no se puede revocar sin
-- montar, precisamente, una lista en base de datos.
-- ─── EL CONTADOR DE INTENTOS ────────────────────────────────────────────────
-- ⚠️ ESTO ES LO QUE HACE QUE UN CÓDIGO DE SEIS DÍGITOS SEA SEGURO, y sin ello
-- el cambio de enlace a código habría sido un paso atrás.
--
-- Un enlace mágico es una cadena larga al azar: adivinarla no es una opción.
-- Un código de seis dígitos tiene un millón de combinaciones, que para una
-- máquina no es nada. Lo que lo salva no es el código, es que solo se pueda
-- fallar unas pocas veces: con cinco intentos, la probabilidad de acertar a
-- ciegas es de cinco entre un millón.
--
-- Va en la fila del código y no en memoria del servidor a propósito: en
-- serverless hay varias instancias y un contador en memoria se reinicia o se
-- reparte, que es como no tenerlo. Ver entrarConCodigo en src/lib/auth.ts.
ALTER TABLE tokens_acceso ADD COLUMN IF NOT EXISTS intentos smallint NOT NULL DEFAULT 0;

-- Buscar el código vivo de alguien es la consulta de cada intento de entrada.
CREATE INDEX IF NOT EXISTS tokens_alumno ON tokens_acceso (alumno_id, creado_en DESC);

CREATE TABLE IF NOT EXISTS sesiones (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alumno_id  uuid NOT NULL REFERENCES alumnos(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expira_en  timestamptz NOT NULL,
  creado_en  timestamptz NOT NULL DEFAULT now(),
  user_agent text
);
CREATE INDEX IF NOT EXISTS sesiones_alumno ON sesiones (alumno_id);

-- ─── Progreso por video ─────────────────────────────────────────────────────
-- Una fila por alumno y video. `numero` es el del temario (1..10) y no una
-- clave foránea: el temario vive en `curso.config.ts`, que es contenido, no
-- datos. Si algún día los videos pasan a la base, esto se convierte en FK.
CREATE TABLE IF NOT EXISTS progreso (
  alumno_id   uuid NOT NULL REFERENCES alumnos(id) ON DELETE CASCADE,
  numero      smallint NOT NULL,
  visto_en    timestamptz,
  -- Quiz superado. Es lo que cuenta para la certificación, no el visionado.
  quiz_ok_en  timestamptz,
  -- Cuántas veces lo ha intentado. Sirve para saber qué video no se entiende.
  intentos    smallint NOT NULL DEFAULT 0,
  PRIMARY KEY (alumno_id, numero)
);

-- ─── Peticiones de acceso ───────────────────────────────────────────────────
-- Para limitar el envío de enlaces mágicos por email, que es el único endpoint
-- que manda correo a una dirección que teclea un desconocido.
CREATE TABLE IF NOT EXISTS peticiones_acceso (
  email     text NOT NULL,
  pedido_en timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS peticiones_acceso_email ON peticiones_acceso (email, pedido_en);

-- ─── Cupones ────────────────────────────────────────────────────────────────
-- ⚠️ UN CUPÓN AQUÍ NO DESCUENTA NADA, PORQUE AQUÍ NO SE COBRA. El pago se hace
-- por teléfono, fuera de este sistema. Lo que un cupón es de verdad en este
-- negocio es una PROMESA con nombre: alguien lo escribe en el formulario, y
-- quien le llama ve en la ficha del lead qué precio le prometieron y por qué
-- canal llegó. Esa es toda su función, y por eso no hay ninguna columna que
-- hable de importes cobrados.
--
-- Las dos cuentas están separadas a propósito:
--  · `veces_pedido` — cuánta gente lo escribió. Mide el alcance del canal.
--  · las altas con ese código — cuántas de esas se convirtieron en cliente.
-- Juntarlas en un solo número escondería justo lo que hay que saber: un cupón
-- con cuarenta peticiones y dos ventas es un cupón que atrae y no cierra.
CREATE TABLE IF NOT EXISTS cupones (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Siempre en MAYÚSCULAS y sin espacios: lo normaliza la aplicación antes de
  -- escribir y antes de buscar, así que "laura20" y "LAURA20" son el mismo.
  codigo       text NOT NULL UNIQUE,
  descripcion  text,
  -- 'porcentaje' | 'importe'. Sin CHECK, por lo mismo que en `rol`: la lista
  -- vive en el código y una restricción aquí obligaría a migrar para ampliarla.
  tipo         text NOT NULL DEFAULT 'porcentaje',
  valor        numeric(10,2) NOT NULL,
  activo       boolean NOT NULL DEFAULT true,
  -- Nulo = no caduca. Nulo = sin tope de usos. Un cupón sin límites es una
  -- decisión válida y frecuente; obligar a poner fechas inventadas no lo es.
  caduca_en    timestamptz,
  usos_max     integer,
  veces_pedido integer NOT NULL DEFAULT 0,
  -- De qué agente es, si es de alguno. Sirve para saber a quién atribuir el
  -- lead que llegue con él.
  agente_id    uuid REFERENCES alumnos(id) ON DELETE SET NULL,
  creado_por   uuid REFERENCES alumnos(id) ON DELETE SET NULL,
  creado_en    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cupones_activo ON cupones (activo, creado_en DESC);

-- El código con el que llegó cada alumno, si llegó con alguno. Se guarda el
-- TEXTO y no una clave foránea: si algún día se borra el cupón, la ficha del
-- alumno tiene que seguir diciendo con qué promesa entró.
ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS cupon text;

-- ─── LO QUE PIDE EL ALTA DESDE LA WEB (13-10-2026) ──────────────────────────
-- Hasta hoy las cuentas las creaba un agente desde el panel y con el correo
-- bastaba. Con /subscribe se da de alta la propia persona, y estas son las
-- columnas de lo que escribe.
--
-- ⚠️ EL APELLIDO VA APARTE DE `nombre` Y NO PEGADO A ÉL. Partir "Ana Ruiz
-- Pérez" después, adivinando dónde acaba el nombre, falla con cualquier
-- apellido compuesto, que en esta clientela son la mitad. Se pregunta en dos
-- campos y se guarda en dos.
ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS apellido text;

-- ⚠️ EL TELÉFONO SE GUARDA TAL Y COMO LO ESCRIBEN. Nada de normalizar a E.164
-- aquí: esta gente escribe "(385) 588-3717", "385 588 3717" y "+1 385…", y una
-- normalización a medias deja números que no se pueden marcar. Lo arregla quien
-- lo vaya a marcar, o el día que haya envío de SMS de verdad.
ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS telefono text;

-- Si ese número recibe WhatsApp. Lo pregunta el formulario con una casilla.
-- Con público hispano en EE. UU. la mitad de los números son de WhatsApp y la
-- otra mitad de SMS, y sin esto se adivina en cada contacto.
ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS whatsapp boolean;

-- ⚠️ AQUÍ HUBO `ciudad` Y `estado` Y NO LLEGARON A PRODUCCIÓN. Se añadieron el
-- 13-10-2026 por la zona horaria de la llamada de equipo y el cliente los
-- quitó el mismo día, antes de correr la migración. No hay nada que revertir;
-- si vuelven a hacer falta, que vuelvan con un uso concreto detrás.

-- Cómo nos encontró: 'revista' | 'facebook' | 'instagram' | 'tiktok' |
-- 'youtube' | 'referido' | 'otro'.
--
-- Sin CHECK, por lo mismo que `rol` y `tipo`: la lista vive en el código y una
-- restricción aquí obligaría a migrar cada vez que se abra un canal nuevo.
--
-- ⚠️ NO ES LO MISMO QUE `cupon` NI LO SUSTITUYE. Esto dice por dónde llegó;
-- `cupon` dice con qué código, y `alta_por` a qué Embajador se le atribuye.
-- Alguien puede decir "me lo contó un amigo" sin traer código, y eso es un dato
-- distinto de no haber dicho nada.
ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS origen text;

-- Para contar de dónde viene la gente sin recorrer la tabla entera.
CREATE INDEX IF NOT EXISTS alumnos_origen ON alumnos (origen, alta_en DESC);

-- ─── REGISTROS DE /register (10-12-2026) ────────────────────────────────────
-- Quien se apunta en /register: nombre, correo, teléfono y cómo nos conoció.
-- NO es una cuenta de `alumnos`: es un lead. El equipo lo contacta y, desde
-- /student/leads, el admin decide a quién convertir en alumno o en agente.
-- Al hacerlo se crea la cuenta y `alumno_id` apunta a ella.
--
-- ⚠️ LOS DOS CONSENTIMIENTOS VAN EN DOS COLUMNAS, Y CON FECHA E IP. Aceptar el
-- aviso de privacidad y los términos es obligatorio; aceptar marketing es
-- opcional y aparte. Juntarlos haría que el permiso de marketing fuera
-- condición para registrarse, que es justo lo que la TCPA no deja. La IP y la
-- fecha son la prueba si alguien dice que nunca aceptó.
--
-- ⚠️ UNA FILA POR CORREO. Si se registra dos veces se actualizan sus datos.
CREATE TABLE IF NOT EXISTS registros (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre            text NOT NULL,
  email             text NOT NULL UNIQUE,
  telefono          text NOT NULL,
  -- 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'evento' |
  -- 'recomendacion' | 'google' | 'revista' | 'otro'. Sin CHECK, como `rol`:
  -- la lista vive en `src/config/register.config.ts`.
  como_nos_conocio  text NOT NULL,
  acepta_marketing  boolean NOT NULL DEFAULT false,
  acepta_legal      boolean NOT NULL,
  idioma            text NOT NULL DEFAULT 'es',
  ip                text,
  user_agent        text,
  -- Si llegó a GHL y si salió el correo de confirmación.
  enviado_ghl       boolean NOT NULL DEFAULT false,
  enviado_correo    boolean NOT NULL DEFAULT false,
  -- La cuenta que se le creó desde el panel. NULL = sigue siendo lead.
  alumno_id         uuid REFERENCES alumnos(id) ON DELETE SET NULL,
  convertido_en     timestamptz,
  creado_en         timestamptz NOT NULL DEFAULT now(),
  actualizado_en    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS registros_fecha ON registros (creado_en DESC);
-- Qué formulario lo mandó (11-12-2026): register, inicio, lista, guias,
-- crear-cuenta. La app la agrega sola si falta (ver `hayColumnaFormulario`).
ALTER TABLE registros ADD COLUMN IF NOT EXISTS formulario text;
