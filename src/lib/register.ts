import { contacto, sitio, copy } from "@config/curso.config";
import { etiquetaComoNosConocio } from "@config/register.config";
import { correoMarca, escapar, COLOR, FUENTE, type CorreoMarca } from "@lib/correo";
import type { Signup } from "@lib/data";
import type { Idioma } from "@i18n/idioma";
import { ghlApiConfigurada, guardarContactoGhl } from "@lib/ghlApi";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * LO QUE PASA DESPUÉS DE GUARDAR UN REGISTRO DE /register
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Tres salidas, y ninguna puede tumbar el registro: cuando se llaman, la
 * persona YA está en la base y el admin ya la ve. Si una falla, queda anotado
 * en la fila (`enviado_ghl`, `enviado_correo`).
 *
 *   1. GHL — el contacto entra al CRM con sus etiquetas.
 *   2. Correo a la persona — la confirmación del registro.
 *   3. Aviso interno — a NOTIFY_EMAIL_TO, para enterarse en el momento.
 */

// ─── 1 · GoHighLevel ─────────────────────────────────────────────────────────

/**
 * ⚠️ UN WEBHOOK PROPIO SI LO HAY, EL DE LA LANDING SI NO. Con
 * `GHL_REGISTRO_WEBHOOK_URL` el registro puede tener su propio workflow en
 * GHL. Sin él, entra por `GHL_WEBHOOK_URL` y se distingue por la etiqueta
 * `registro`.
 */
const webhookRegistro = (): string | null =>
  import.meta.env.GHL_REGISTRO_WEBHOOK_URL || import.meta.env.GHL_WEBHOOK_URL || null;

export const ghlRegistroConectado = (): boolean => ghlApiConfigurada() || !!webhookRegistro();

/** El cuerpo que recibe GHL. */
export function payloadGhl(s: Signup) {
  const [nombre, ...resto] = s.name.trim().split(/\s+/);
  return {
    first_name: nombre ?? s.name,
    last_name: resto.join(" ") || undefined,
    name: s.name,
    email: s.email,
    phone: s.phone,
    source: `emprende180.com · registro · ${s.source}`,
    tags: [
      "emprende180",
      "registro",
      `como-nos-conocio:${s.source}`,
      /* ⚠️ LA ETIQUETA DE MARKETING ES LA QUE MANDA EN GHL. Los workflows de
         promoción tienen que filtrar por `acepta-marketing`; a quien no lo
         marcó solo se le escribe sobre su registro. */
      s.marketing ? "acepta-marketing" : "sin-marketing",
    ],
    como_nos_conocio: etiquetaComoNosConocio(s.source),
    idioma: s.language,
    /* La prueba de los consentimientos: qué aceptó, cuándo y desde qué IP. */
    acepta_marketing: s.marketing,
    acepta_privacidad_terminos: s.legal,
    consentimiento_fecha: s.updatedAt.toISOString(),
    ip_consentimiento: s.ip ?? undefined,
    portal_id: s.id,
  };
}

/** Devuelve `true` solo si GHL aceptó el contacto. Nunca lanza. */
export async function enviarRegistroAGhl(s: Signup): Promise<boolean> {
  /* Con token de GHL va por la API (no cobra por registro): ver `ghlApi.ts`.
     El rastro del consentimiento queda como nota en la ficha. */
  if (ghlApiConfigurada()) {
    const p = payloadGhl(s);
    return guardarContactoGhl(
      {
        email: p.email,
        name: p.name,
        phone: p.phone,
        source: p.source,
        tags: p.tags,
        nota: [
          "Registro web (emprende180.com/register)",
          `Cómo nos conoció: ${p.como_nos_conocio}`,
          `Idioma: ${p.idioma}`,
          `Acepta marketing (correos, llamadas y SMS): ${p.acepta_marketing ? "sí" : "no"}`,
          `Acepta privacidad y términos: ${p.acepta_privacidad_terminos ? "sí" : "no"}`,
          `Fecha del consentimiento: ${p.consentimiento_fecha}`,
          p.ip_consentimiento ? `IP: ${p.ip_consentimiento}` : "",
          `Id en el portal: ${p.portal_id}`,
        ]
          .filter(Boolean)
          .join("\n"),
      },
      "registro",
    );
  }
  const url = webhookRegistro();
  if (!url) return false;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadGhl(s)),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      const texto = (await r.text().catch(() => "")).slice(0, 300);
      console.error(`[registro] GHL respondió ${r.status}: ${texto}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[registro] No se pudo llamar a GHL:", error);
    return false;
  }
}

// ─── 2 · El correo a la persona ──────────────────────────────────────────────

/* Las tres primeras cifras de "El programa" de la portada, para no inventar
   otras: 90 días de plan, 2 horas al día, 6 fases de crecimiento. */
const datosPrograma = (l: Idioma) =>
  copy.identidad.datos.slice(0, 3).map((d) => ({ valor: d.valor[l], etiqueta: d.etiqueta[l] }));

export const plantillaRegistro: Record<Idioma, (nombre: string) => CorreoMarca> = {
  es: (n) => ({
    lang: "es",
    asunto: `${n}, tu registro en Emprende180 está confirmado`,
    preheader: "Gracias por registrarte. Te contactamos muy pronto.",
    saludo: `Hola, ${n}:`,
    encabezado: {
      kicker: "Registro confirmado",
      titulo: `¡Listo, ${n}!`,
      remate: sitio.claim.es,
    },
    parrafos: [
      "Gracias por registrarte. Ya tenemos tus datos y alguien del equipo te va a contactar en persona para contarte cómo se entra en la comunidad de Embajadores de Emprende180.",
      "Emprende180 es un programa para construir un negocio propio con método, constancia y acompañamiento real, sin inversión inicial.",
    ],
    datos: datosPrograma("es"),
    cta: { texto: "Ver cómo funciona", url: `${sitio.url}/programs` },
    porQue:
      "Si quieres adelantarte, responde a este correo y cuéntanos qué te gustaría saber. Recibes este correo porque te registraste en emprende180.com. Si no fuiste tú, ignóralo: no te volveremos a escribir.",
  }),
  en: (n) => ({
    lang: "en",
    asunto: `${n}, your Entrepreneur180 registration is confirmed`,
    preheader: "Thanks for signing up. We'll be in touch very soon.",
    saludo: `Hi ${n},`,
    encabezado: {
      kicker: "Registration confirmed",
      titulo: `You're in, ${n}!`,
      remate: sitio.claim.en,
    },
    parrafos: [
      "Thanks for signing up. We have your details, and someone from the team will reach out personally to explain how to join the Entrepreneur180 Ambassador community.",
      "Entrepreneur180 is a program to build a business of your own, with method, consistency and real support, with no upfront investment.",
    ],
    datos: datosPrograma("en"),
    cta: { texto: "See how it works", url: `${sitio.url}/programs` },
    porQue:
      "If you'd like to get ahead, reply to this email and tell us what you'd like to know. You are receiving this email because you signed up on emprende180.com. If that was not you, ignore it: we will not write again.",
  }),
};

// ─── 3 · El aviso al equipo ──────────────────────────────────────────────────

/**
 * El aviso interno, en HTML desde el 11-12-2026 (Pedro: "el diseño es
 * horrible"). Antes era texto plano con columnas alineadas a espacios, que en
 * Gmail se desalinean. Encabezado navy con el nombre, una tabla con los datos
 * y dos botones: llamar y abrir Registros. Siempre en español: lo lee el
 * equipo, no la persona.
 */
export function avisoRegistro(
  s: Signup,
  opciones: {
    rotulo?: string;
    nota?: string;
    /** Filas propias (etiqueta, valor YA escapado en HTML, valor en texto). Si no vienen, las de un registro. */
    filas?: [string, string, string][];
    asunto?: string;
  } = {},
): { asunto: string; html: string; text: string } {
  const rotulo = opciones.rotulo ?? "Nuevo registro";
  const nota =
    opciones.nota ??
    `Si respondes a este correo, le escribes directo a ${s.name.split(/\s+/)[0] || s.name}. Desde Registros lo conviertes en alumno o agente.`;
  const fecha = s.createdAt.toLocaleString("es-MX", {
    timeZone: "America/Denver",
    dateStyle: "long",
    timeStyle: "short",
  });
  const tel = s.phone.replace(/[^\d+]/g, "");
  const panel = `${sitio.url}/student/leads`;
  const como = etiquetaComoNosConocio(s.source);
  const idioma = s.language === "en" ? "Inglés" : "Español";
  const logoBlanco = sitio.logoHorizontalBlanco;

  const pastilla = (si: boolean) =>
    `<span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;${
      si ? `background:#E3F6F3;color:${COLOR.tealOscuro};` : `background:${COLOR.fondo};color:${COLOR.tintaSuave};`
    }">${si ? "Sí aceptó" : "No aceptó"}</span>`;

  const enlaceCorreo = `<a href="mailto:${escapar(s.email)}" style="color:${COLOR.tealOscuro};text-decoration:none;font-weight:700;">${escapar(s.email)}</a>`;
  const enlaceTel = `<a href="tel:${escapar(tel)}" style="color:${COLOR.tealOscuro};text-decoration:none;font-weight:700;">${escapar(s.phone)}</a>`;
  const filasTodas: [string, string, string][] = opciones.filas
    ? [["Correo", enlaceCorreo, s.email], ...(s.phone ? [["Teléfono", enlaceTel, s.phone] as [string, string, string]] : []), ...opciones.filas]
    : [
        ["Correo", enlaceCorreo, s.email],
        ["Teléfono", enlaceTel, s.phone],
        ["Cómo nos conoció", escapar(como), como],
        ["Marketing", pastilla(s.marketing), s.marketing ? "Sí aceptó" : "No aceptó"],
        ["Idioma", idioma, idioma],
      ];
  const filas = filasTodas.map(([k, v]) => [k, v] as [string, string]);
  const filasHtml = filas
    .map(
      ([k, v], i) => `<tr>
        <td width="38%" style="padding:14px 0;${i ? `border-top:1px solid ${COLOR.linea};` : ""}font-family:${FUENTE};font-size:13px;line-height:18px;color:${COLOR.tintaSuave};">${k}</td>
        <td style="padding:14px 0;${i ? `border-top:1px solid ${COLOR.linea};` : ""}font-family:${FUENTE};font-size:15px;line-height:20px;color:${COLOR.tinta};">${v}</td>
      </tr>`,
    )
    .join("\n      ");

  const boton = (texto: string, url: string, lleno: boolean) => `<td align="center" bgcolor="${lleno ? COLOR.tealOscuro : COLOR.blanco}" style="border-radius:999px;${lleno ? "" : `border:2px solid ${COLOR.navy};`}">
          <a href="${escapar(url)}" target="_blank" style="display:inline-block;padding:${lleno ? "14px 28px" : "12px 26px"};font-family:${FUENTE};font-size:13px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${lleno ? COLOR.blanco : COLOR.navy};text-decoration:none;border-radius:999px;">${texto}</a>
        </td>`;

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nuevo registro</title>
</head>
<body style="margin:0;padding:0;background:${COLOR.fondo};">
<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:${COLOR.fondo};">${escapar(opciones.filas ? `${s.name} · ${rotulo}` : `${s.name} · ${s.phone} · ${como}`)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.fondo}" style="background:${COLOR.fondo};">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
        <tr>
          <td bgcolor="${COLOR.navyProfundo}" style="background:${COLOR.navyProfundo};border-radius:16px 16px 0 0;padding:30px 36px;">
            <img src="${sitio.url}${logoBlanco.src}" width="140" alt="Emprende180" style="display:block;width:140px;height:auto;border:0;">
            <p style="margin:26px 0 0;font-family:${FUENTE};font-size:12px;line-height:16px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${COLOR.teal};">${escapar(rotulo)}</p>
            <p style="margin:8px 0 0;font-family:${FUENTE};font-size:26px;line-height:32px;font-weight:800;color:${COLOR.blanco};">${escapar(s.name)}</p>
            <p style="margin:6px 0 0;font-family:${FUENTE};font-size:13px;line-height:19px;color:${COLOR.tintaPie};">${escapar(fecha)} (hora de Utah)</p>
          </td>
        </tr>
        <tr>
          <td bgcolor="${COLOR.blanco}" style="background:${COLOR.blanco};border:1px solid ${COLOR.linea};border-top:0;border-radius:0 0 16px 16px;padding:14px 36px 32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      ${filasHtml}
            </table>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;">
              <tr>
                ${tel ? `${boton("Llamar", `tel:${tel}`, true)}
                <td width="12" style="font-size:0;line-height:0;">&nbsp;</td>` : ""}
                ${boton("Ver en Registros", panel, !tel)}
              </tr>
            </table>
            <p style="margin:22px 0 0;font-family:${FUENTE};font-size:12px;line-height:18px;color:${COLOR.tintaSuave};">${escapar(nota)}</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  const text = [
    `${rotulo}: ${s.name}`,
    fecha + " (hora de Utah)",
    ``,
    ...filasTodas.map(([k, , t]) => `${k}: ${t}`),
    ``,
    nota,
    `Registros: ${panel}`,
  ].join("\n");

  return { asunto: opciones.asunto ?? `${rotulo}: ${s.name}${s.phone ? ` · ${s.phone}` : ""}`, html, text };
}

/**
 * El aviso interno de los formularios de la portada (`/api/lead`: lista de
 * artículos, guías de Recursos, mini-curso y "Quiero empezar"), con el mismo
 * diseño que el de /register. Hasta el 17-12-2026 salía en texto plano y en
 * la bandeja no se sabía ni de dónde venía (Pedro: "llegaron leads al correo
 * sin diseño y feo"). El ASUNTO no cambia: el equipo filtra por él.
 */
export function avisoLead(l: {
  nombre: string;
  email: string;
  telefono?: string;
  origen: string;
  idioma: Idioma;
  recomendadoPor?: string;
  cupon?: string;
  referer?: string | null;
  fecha: Date;
  asunto: string;
}): { asunto: string; html: string; text: string } {
  const FORMULARIOS: Record<string, string> = {
    lista: "Lista de artículos (portada)",
    guias: "Guías de Recursos",
    informes: "Quiero empezar (precio)",
    hero: "Mini-curso (portada, arriba)",
    "lead-magnet": "Mini-curso (portada)",
    cierre: "Mini-curso (final de la portada)",
    modal: "Mini-curso (ventana)",
    footer: "Mini-curso (pie de página)",
  };
  const formulario = FORMULARIOS[l.origen] ?? l.origen;
  const rotulo =
    l.origen === "informes"
      ? "Quiere empezar"
      : l.origen === "lista" || l.origen === "guias"
        ? "Nuevo lead · lista de artículos"
        : "Nuevo lead · mini-curso";
  const pagina = (() => {
    if (!l.referer) return "Entró directo";
    const NOMBRES: Record<string, string> = {
      "/": "Portada", "/about": "Quiénes somos", "/programs": "Programas", "/resources": "Recursos",
      "/events": "Eventos", "/register": "Registro", "/subscribe": "Crear cuenta", "/blog": "Blog",
    };
    try {
      const u = new URL(l.referer);
      if (!u.host.endsWith("emprende180.com") && !u.host.startsWith("localhost")) return `Otro sitio: ${u.host}`;
      const ruta = u.pathname.replace(/\/$/, "") || "/";
      const nombre = NOMBRES[ruta] ?? (ruta.startsWith("/blog/") ? `Artículo del blog (${ruta.slice(6)})` : ruta);
      const lang = u.searchParams.get("lang");
      const utm = u.searchParams.get("utm_source");
      return `${nombre}${lang ? ` · en ${lang === "en" ? "inglés" : "español"}` : ""}${utm ? ` · llegó por ${utm}` : ""}`;
    } catch { return l.referer; }
  })();
  const filas: [string, string, string][] = [
    ["Formulario", `<strong>${escapar(formulario)}</strong>`, formulario],
    ...(l.recomendadoPor ? [["Le mandó", escapar(l.recomendadoPor), l.recomendadoPor] as [string, string, string]] : []),
    ...(l.cupon ? [["Cupón", escapar(l.cupon), l.cupon] as [string, string, string]] : []),
    ["Desde la página", escapar(pagina), pagina],
    ["Idioma", l.idioma === "en" ? "Inglés" : "Español", l.idioma === "en" ? "Inglés" : "Español"],
  ];
  const nota =
    l.origen === "lista" || l.origen === "guias"
      ? `Pidió recibir los artículos: no hay que llamarle. Si respondes a este correo, le escribes directo a ${l.nombre.split(/\s+/)[0] || l.nombre}.`
      : `Si respondes a este correo, le escribes directo a ${l.nombre.split(/\s+/)[0] || l.nombre}. También aparece en Registros.`;
  return avisoRegistro(
    {
      name: l.nombre,
      email: l.email,
      phone: l.telefono ?? "",
      source: `form:${l.origen}`,
      marketing: false,
      language: l.idioma,
      createdAt: l.fecha,
    } as unknown as Signup,
    { rotulo, nota, filas, asunto: l.asunto },
  );
}

/**
 * Solo el aviso al equipo, sin confirmación a la persona. Lo usa Crear cuenta
 * (/subscribe), que ya le manda su propio enlace de acceso. Nunca lanza.
 */
export async function avisarEquipo(s: Signup, opciones: { rotulo?: string; nota?: string }): Promise<boolean> {
  const apiKey = import.meta.env.RESEND_API_KEY;
  const from = import.meta.env.NOTIFY_EMAIL_FROM;
  const to = import.meta.env.NOTIFY_EMAIL_TO;
  if (!apiKey || !from || !to) return false;
  const aviso = avisoRegistro(s, opciones);
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: from.includes("<") ? from : `${sitio.nombre.es} <${from}>`,
        to: to.split(",").map((t: string) => t.trim()).filter(Boolean),
        reply_to: s.email,
        subject: aviso.asunto,
        html: aviso.html,
        text: aviso.text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("[registro] Resend rechazó el aviso:", await r.text().catch(() => ""));
    return r.ok;
  } catch (error) {
    console.error("[registro] No se pudo mandar el aviso:", error);
    return false;
  }
}

/**
 * Manda la confirmación y el aviso interno. Devuelve si salió la confirmación.
 *
 * Sin Resend configurado no manda nada y devuelve `false`: en localhost el
 * correo se mira en `/dev/correo?tipo=registro`.
 */
export async function enviarCorreosRegistro(s: Signup, repetido: boolean): Promise<boolean> {
  const apiKey = import.meta.env.RESEND_API_KEY;
  const from = import.meta.env.NOTIFY_EMAIL_FROM;
  const to = import.meta.env.NOTIFY_EMAIL_TO;
  if (!apiKey || !from) {
    console.warn("[registro] Sin RESEND_API_KEY / NOTIFY_EMAIL_FROM: no sale ningún correo.");
    return false;
  }
  /* ⚠️ UN SEGUNDO REGISTRO NO MANDA UN SEGUNDO CORREO. */
  if (repetido) return s.sentEmail;

  const remitente = (l: Idioma) => (from.includes("<") ? from : `${sitio.nombre[l]} <${from}>`);
  const enviar = (cuerpo: Record<string, unknown>) =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(8000),
    });

  const plantilla = plantillaRegistro[s.language](s.name.split(/\s+/)[0] || s.name);
  const correo = correoMarca(plantilla);
  const aviso = avisoRegistro(s);

  const [confirmacion] = await Promise.allSettled([
    enviar({
      from: remitente(s.language),
      to: [s.email],
      reply_to: contacto.email,
      subject: plantilla.asunto,
      html: correo.html,
      text: correo.text,
    }),
    to
      ? enviar({
          from: remitente("es"),
          to: [to],
          reply_to: s.email,
          subject: aviso.asunto,
          html: aviso.html,
          text: aviso.text,
        })
      : Promise.resolve(null),
  ]);

  if (confirmacion.status === "rejected") {
    console.error("[registro] Error al mandar la confirmación:", confirmacion.reason);
    return false;
  }
  if (!confirmacion.value.ok) {
    console.error("[registro] Resend rechazó la confirmación:", await confirmacion.value.text().catch(() => ""));
    return false;
  }
  return true;
}
