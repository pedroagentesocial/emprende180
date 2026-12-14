import type { Txt } from "@i18n/idioma";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * /fotos — las fotos del evento (14-12-2026, pedido de Pedro)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Después del evento, cada asistente entra, encuentra SU foto (una por
 * persona), la descarga con el marco de Emprende180, la publica en Instagram o
 * Facebook etiquetando a @emprende180academy y nos avisa por mensaje directo.
 * Ese mensaje entra a Conversaciones de GHL y ahí el equipo le da el descuento y
 * el acceso al curso introductorio (el acceso lo da el encargado de GHL).
 *
 * Galería ABIERTA: no sabemos el nombre de cada quien, así que las fotos van
 * numeradas y se buscan por número.
 *
 * ⚠️ LO QUE FALTA (sale resaltado en ámbar en la página hasta que se llene):
 *   · El nombre del evento.
 *   · El descuento: de cuánto y en qué.
 *   · Las fotos reales: están en Drive. Se copian a `public/fotos-evento/`
 *     como 01.jpg, 02.jpg… y se cambia `fotos` abajo.
 */

/** Marcador de pendiente: el `[COMPLETAR` lo resalta `<T resaltar>`. */
const FALTA_EVENTO = "[COMPLETAR: evento]";
const FALTA_DESCUENTO = "[COMPLETAR: descuento]";

export const fotosEvento = {
  /** Va dentro del marco de cada foto descargada; corto, cabe en una línea. */
  nombreEnMarco: "Nombre del evento",
  /** Fecha del evento: el sábado 12 de diciembre de 2026. */
  fechaMarco: "12.12.2026",
  instagram: "emprende180academy",

  titulo: { es: "Tus fotos del evento", en: "Your event photos" } satisfies Txt,
  descripcion: {
    es: "Descarga tu foto del evento con el marco de Emprende180, publícala etiquetándonos y recibe tu regalo.",
    en: "Download your event photo with the Entrepreneur180 frame, post it tagging us and get your gift.",
  } satisfies Txt,

  fecha: { es: "Sábado 12 de diciembre de 2026", en: "Saturday, December 12, 2026" } satisfies Txt,
  h1: { es: "Tus fotos del {evento}", en: "Your photos from {evento}" } satisfies Txt,
  evento: { es: FALTA_EVENTO, en: FALTA_EVENTO } satisfies Txt,
  lead: {
    es: "Gracias por venir. Descarga tu foto con el marco de Emprende180, súbela etiquetándonos y te regalamos un descuento y nuestro curso introductorio.",
    en: "Thanks for coming. Download your photo with the Entrepreneur180 frame, post it tagging us and we'll give you a discount and our intro course.",
  } satisfies Txt,
  buscar: { es: "Buscar mi foto", en: "Find my photo" } satisfies Txt,
  regaloCorto: { es: "{descuento} + curso gratis", en: "{descuento} + free course" } satisfies Txt,
  descuento: { es: FALTA_DESCUENTO, en: FALTA_DESCUENTO } satisfies Txt,

  galeria: {
    titulo: { es: "Encuentra tu foto", en: "Find your photo" } satisfies Txt,
    texto: {
      es: "Toca tu foto para verla en grande y descargarla. Cada persona tiene la suya.",
      en: "Tap your photo to see it bigger and download it. Everyone has their own.",
    } satisfies Txt,
    conMarco: { es: "Con marco", en: "With frame" } satisfies Txt,
    sinMarco: { es: "Sin marco", en: "No frame" } satisfies Txt,
    buscar: { es: "Número de foto, ej. 24", en: "Photo number, e.g. 24" } satisfies Txt,
    cuenta: { es: "{n} de {total} fotos", en: "{n} of {total} photos" } satisfies Txt,
    foto: { es: "Foto {n}", en: "Photo {n}" } satisfies Txt,
    ninguna: { es: "No hay ninguna foto con ese número.", en: "There's no photo with that number." } satisfies Txt,
  },

  visor: {
    texto: {
      es: "Descárgala y publícala en Instagram o Facebook etiquetando a Emprende180.",
      en: "Download it and post it on Instagram or Facebook tagging Entrepreneur180.",
    } satisfies Txt,
    conMarco: { es: "Descargar con marco", en: "Download with frame" } satisfies Txt,
    sinMarco: { es: "Descargar sin marco", en: "Download without frame" } satisfies Txt,
    preparando: { es: "Preparando tu foto…", en: "Preparing your photo…" } satisfies Txt,
    copiar: { es: "Copiar", en: "Copy" } satisfies Txt,
    copiado: { es: "Copiado", en: "Copied" } satisfies Txt,
    cerrar: { es: "Cerrar", en: "Close" } satisfies Txt,
    pasos: [
      { es: "Descarga tu foto.", en: "Download your photo." },
      { es: "Publícala en tu feed o tus historias.", en: "Post it on your feed or stories." },
      { es: "Etiqueta a @emprende180academy.", en: "Tag @emprende180academy." },
      { es: "Avísanos por mensaje que ya la subiste.", en: "Message us that you posted it." },
    ] satisfies Txt[],
  },

  ganar: {
    titulo: { es: "Cómo ganas tu regalo", en: "How to get your gift" } satisfies Txt,
    pasos: [
      { t: { es: "Descarga tu foto", en: "Download your photo" }, d: { es: "Con el marco de Emprende180.", en: "With the Entrepreneur180 frame." } },
      { t: { es: "Publícala", en: "Post it" }, d: { es: "En Instagram o Facebook, en tu feed o en historias.", en: "On Instagram or Facebook, in your feed or stories." } },
      { t: { es: "Etiquétanos", en: "Tag us" }, d: { es: "@emprende180academy", en: "@emprende180academy" } },
      { t: { es: "Avísanos por mensaje", en: "Message us" }, d: { es: "Escríbenos por Instagram o Facebook que ya la subiste.", en: "Write to us on Instagram or Facebook that you posted it." } },
      { t: { es: "Recibe tu regalo", en: "Get your gift" }, d: { es: "{descuento} + curso introductorio.", en: "{descuento} + intro course." } },
    ] satisfies { t: Txt; d: Txt }[],
    nota: {
      es: "Si tu perfil es privado, mándanos una captura de tu publicación en el mensaje.",
      en: "If your profile is private, send us a screenshot of your post in the message.",
    } satisfies Txt,
  },

  /* ⚠️ FOTOS DE EJEMPLO. Se cambian por las del evento (Drive) cuando lleguen:
     una por persona, numeradas en orden. `w` y `h` son las medidas reales. */
  fotos: [
    { src: "/imagenes/hero/banco-charla.webp", w: 1400, h: 1800 },
    { src: "/imagenes/pedro/pedro-brazos.webp", w: 1200, h: 1678 },
    { src: "/imagenes/hero/banco-llamada.webp", w: 1400, h: 1800 },
    { src: "/imagenes/hero/banco-tiempo.webp", w: 1400, h: 1800 },
    { src: "/imagenes/pedro/pedro-punch.webp", w: 1200, h: 1498 },
    { src: "/imagenes/hero/banco-casa-oficina.webp", w: 1400, h: 1800 },
    { src: "/imagenes/pedro/pedro-bosque.webp", w: 1200, h: 1868 },
    { src: "/imagenes/hero/banco-charla.webp", w: 1400, h: 1800 },
    { src: "/imagenes/hero/banco-llamada.webp", w: 1400, h: 1800 },
    { src: "/imagenes/hero/banco-tiempo.webp", w: 1400, h: 1800 },
    { src: "/imagenes/pedro/pedro-brazos.webp", w: 1200, h: 1678 },
    { src: "/imagenes/hero/banco-casa-oficina.webp", w: 1400, h: 1800 },
    { src: "/imagenes/pedro/pedro-punch.webp", w: 1200, h: 1498 },
    { src: "/imagenes/pedro/pedro-bosque.webp", w: 1200, h: 1868 },
    { src: "/imagenes/hero/banco-charla.webp", w: 1400, h: 1800 },
  ],
} as const;
