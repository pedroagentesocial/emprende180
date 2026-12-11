import type { Txt } from "@i18n/idioma";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * /register — el registro de interesados
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Una página de registro y nada más: quien la llena es un lead. El equipo lo
 * contacta y, desde /student/leads, el admin decide a quién hacer alumno o
 * agente.
 *
 * ⚠️ NO ES /subscribe. Aquel crea una cuenta y abre sesión en el momento; este
 * solo deja los datos. La cuenta la crea una persona después de hablar con él.
 */
export const registro = {
  titulo: {
    es: "Regístrate y forma parte de Emprende180",
    en: "Sign up and become part of Entrepreneur180",
  } as Txt,
  subtitulo: {
    es: "Déjanos tus datos y te contamos cómo empezar tu propio negocio con método, acompañamiento real y solo 2 horas al día.",
    en: "Leave your details and we'll show you how to start your own business with a method, real support and just 2 hours a day.",
  } as Txt,

  exito: {
    titulo: { es: "¡Listo, ya estás registrado!", en: "You're in!" } as Txt,
    texto: {
      es: "Te mandamos un correo de confirmación. Alguien del equipo te va a contactar muy pronto.",
      en: "We sent you a confirmation email. Someone from the team will reach out very soon.",
    } as Txt,
  },
} as const;

/**
 * ¿Cómo nos conociste? El `valor` es lo que se guarda y lo que llega a GHL
 * (`como-nos-conocio:<valor>`); cambiarlo parte las estadísticas en dos, así
 * que se cambia la etiqueta, no el valor.
 *
 * Las redes van una por una y no como "Redes sociales" a secas: saber CUÁL
 * red trae gente es lo que dice dónde invertir. En el formulario se agrupan
 * bajo "Redes sociales", así que se leen como una sola opción con detalle.
 */
export const COMO_NOS_CONOCIO = [
  { valor: "facebook", grupo: "redes", es: "Facebook", en: "Facebook" },
  { valor: "instagram", grupo: "redes", es: "Instagram", en: "Instagram" },
  { valor: "tiktok", grupo: "redes", es: "TikTok", en: "TikTok" },
  { valor: "youtube", grupo: "redes", es: "YouTube", en: "YouTube" },
  { valor: "whatsapp", grupo: "redes", es: "WhatsApp", en: "WhatsApp" },
  { valor: "evento", grupo: "otros", es: "En un evento", en: "At an event" },
  { valor: "recomendacion", grupo: "otros", es: "Me lo recomendó alguien", en: "Someone recommended it" },
  { valor: "google", grupo: "otros", es: "Buscando en Google", en: "Searching on Google" },
  { valor: "revista", grupo: "otros", es: "Una revista", en: "A magazine" },
  { valor: "otro", grupo: "otros", es: "De otra forma", en: "Some other way" },
] as const;

export type ComoNosConocio = (typeof COMO_NOS_CONOCIO)[number]["valor"];
export const VALORES_COMO_NOS_CONOCIO = COMO_NOS_CONOCIO.map((o) => o.valor) as [
  ComoNosConocio,
  ...ComoNosConocio[],
];

/**
 * Los registros que NO vienen de /register (desde el 11-12-2026) guardan de
 * dónde llegaron con un prefijo, porque esos formularios no preguntan "¿cómo
 * nos conociste?":
 *   · `form:<origen>`   → la lista del inicio, las guías de Recursos, etc.
 *   · `cuenta:<origen>` → Crear cuenta (/subscribe); el origen es el canal
 *     que eligió ahí (instagram, revista, referido…).
 */
const FORMULARIOS: Record<string, { es: string; en: string }> = {
  lista: { es: "Lista de novedades (inicio)", en: "Updates list (home)" },
  guias: { es: "Guías de Recursos", en: "Resources guides" },
  informes: { es: "El primer paso (inicio)", en: "The first step (home)" },
};
const CANALES_CUENTA: Record<string, { es: string; en: string }> = {
  referido: { es: "Me lo recomendó alguien", en: "Someone recommended it" },
};

/** De qué formulario vino, para el panel y el CSV (desde el 11-12-2026). */
const NOMBRES_FORMULARIO: Record<string, { es: string; en: string }> = {
  register: { es: "Página /register", en: "/register page" },
  inicio: { es: "Inicio · El primer paso", en: "Home · The first step" },
  lista: { es: "Inicio · Lista de novedades", en: "Home · Updates list" },
  guias: { es: "Recursos · Guías", en: "Resources · Guides" },
  "crear-cuenta": { es: "Crear cuenta", en: "Create account" },
};
export const etiquetaFormulario = (valor: string | null, lang: "es" | "en" = "es"): string =>
  valor ? (NOMBRES_FORMULARIO[valor]?.[lang] ?? valor) : "";

/** La etiqueta para el panel y el CSV. */
export const etiquetaComoNosConocio = (valor: string, lang: "es" | "en" = "es"): string => {
  const base = (v: string) =>
    COMO_NOS_CONOCIO.find((o) => o.valor === v)?.[lang] ?? CANALES_CUENTA[v]?.[lang] ?? v;
  if (valor.startsWith("form:")) {
    const o = valor.slice(5);
    const f = FORMULARIOS[o]?.[lang] ?? o;
    return lang === "en" ? `Form: ${f}` : `Formulario: ${f}`;
  }
  if (valor.startsWith("cuenta:")) {
    return lang === "en" ? `Created an account · ${base(valor.slice(7))}` : `Creó su cuenta · ${base(valor.slice(7))}`;
  }
  return base(valor);
};

/**
 * Los dos consentimientos, separados.
 *
 * ⚠️ MARKETING ES OPCIONAL Y LEGAL ES OBLIGATORIO: la TCPA exige que el permiso
 * para mensajes de marketing NO sea condición para registrarse. Si fuera
 * obligatorio, el permiso no valdría.
 */
export const consentimientosRegistro = {
  marketing: {
    es: "Acepto recibir comunicaciones de marketing de Emprende180 por correo electrónico, mensajes de texto y WhatsApp: novedades, eventos y ofertas. La frecuencia varía. Pueden aplicarse tarifas de mensajes y datos. Envía STOP para darte de baja. No es condición para registrarte.",
    en: "I agree to receive marketing communications from Entrepreneur180 by email, text message and WhatsApp: news, events and offers. Message frequency varies. Message and data rates may apply. Text STOP to opt out. Not a condition of signing up.",
  } as Txt,
  legalAntes: { es: "He leído y acepto el ", en: "I have read and agree to the " } as Txt,
  privacidad: { es: "aviso de privacidad", en: "Privacy Policy" } as Txt,
  conector: { es: " y los ", en: " and the " } as Txt,
  terminos: { es: "términos y condiciones", en: "Terms & Conditions" } as Txt,
  legalDespues: { es: ".", en: "." } as Txt,
} as const;
