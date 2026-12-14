import type { Txt } from "@i18n/idioma";
import medidas from "./fotos-evento.medidas.json";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * /event-latin-glam-night — las fotos del evento (14-12-2026, pedido de Pedro)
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
 * El evento: Latin Glam Night, sábado 12 de diciembre de 2026.
 *
 * LAS FOTOS: 613, de la carpeta de Drive "Evento influencer emprende180"
 * (14-12-2026). Están en `public/fotos-evento/`: `g/NNN.jpg` (1440 px, la que
 * se ve en grande), `m/NNN.webp` (520 px, la miniatura) y `o/NNN.jpg` (LA
 * ORIGINAL de la cámara, hasta 5081 px, sin recomprimir; solo se le quitaron
 * los datos EXIF/XMP), numeradas 001… en el
 * orden de sus nombres de archivo, sin datos EXIF. Sus medidas van en
 * `fotos-evento.medidas.json` ([ancho, alto] por foto, en el mismo orden).
 *
 * EL REGALO (14-12-2026, Pedro): cupones de descuento de Revivi, Car Injury
 * Clinic y Pedro Lira El Señor de las Casas, más el curso introductorio. NO se
 * publica cuánto: los cupones los manda el administrador por mensaje cuando
 * la persona avisa que ya subió su foto.
 */


export const fotosEvento = {
  /** Va dentro del marco de cada foto descargada; corto, cabe en una línea. */
  nombreEnMarco: "Latin Glam Night",
  /** Fecha del evento: el sábado 12 de diciembre de 2026. */
  fechaMarco: "12.12.2026",
  instagram: "emprende180academy",

  titulo: { es: "Tus fotos del evento", en: "Your event photos" } satisfies Txt,
  descripcion: {
    es: "Descarga tu foto del evento con el marco de Emprende180, publícala etiquetándonos y recibe tu regalo.",
    en: "Download your event photo with the Entrepreneur180 frame, post it tagging us and get your gift.",
  } satisfies Txt,

  fecha: { es: "Sábado 12 de diciembre de 2026", en: "Saturday, December 12, 2026" } satisfies Txt,
  h1: { es: "Tus fotos de {evento}", en: "Your photos from {evento}" } satisfies Txt,
  evento: { es: "Latin Glam Night", en: "Latin Glam Night" } satisfies Txt,
  lead: {
    es: "Gracias por venir. Descarga tu foto con el marco de Emprende180, súbela etiquetándonos y te regalamos cupones de descuento y nuestro curso introductorio.",
    en: "Thanks for coming. Download your photo with the Entrepreneur180 frame, post it tagging us and we'll give you discount coupons and our intro course.",
  } satisfies Txt,
  buscar: { es: "Buscar mi foto", en: "Find my photo" } satisfies Txt,
  /* El sello del premio junto a las fotos flotantes de la portada (pedido del
     equipo, 14-12-2026). Va APARTE del título, no lo reemplaza. */
  premio: {
    titulo: { es: "Tu noche glam tiene un premio", en: "Your glam night comes with a prize" } satisfies Txt,
    texto: { es: "Sube tu foto, etiquétanos y gana descuentos", en: "Post your photo, tag us and win discounts" } satisfies Txt,
  },
  regaloCorto: { es: "{descuento} + curso gratis", en: "{descuento} + free course" } satisfies Txt,
  descuento: { es: "Cupones de descuento", en: "Discount coupons" } satisfies Txt,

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
    /* En el celular (si puede compartir archivos) los botones cambian: abren
       el menú de compartir del teléfono, que tiene Guardar imagen, Instagram,
       Facebook… Desde una página web no hay otra forma de llegar a esas apps. */
    compartir: { es: "Guardar o compartir", en: "Save or share" } satisfies Txt,
    compartirSin: { es: "Guardar sin marco", en: "Save without frame" } satisfies Txt,
    ayudaCompartir: {
      es: "Se abre el menú de tu celular: toca «Guardar imagen» para tenerla en tu galería, o elige Instagram o Facebook para subirla.",
      en: "Your phone's menu opens: tap “Save Image” to keep it in your gallery, or choose Instagram or Facebook to post it.",
    } satisfies Txt,
    mantener: {
      es: "Mantén el dedo sobre la foto y elige «Guardar en Fotos» o «Descargar imagen».",
      en: "Press and hold the photo and choose “Save to Photos” or “Download image”.",
    } satisfies Txt,
    listo: { es: "Listo", en: "Done" } satisfies Txt,
    /* Calidad de la descarga (14-12-2026: "se bajó la resolución"). Las tres
       salen de la misma foto; cambia el tamaño en píxeles. */
    calidad: { es: "Calidad de la descarga", en: "Download quality" } satisfies Txt,
    calidades: [
      { id: "redes", t: { es: "Para redes", en: "For social" }, d: { es: "Ligera", en: "Light" } },
      { id: "alta", t: { es: "Alta", en: "High" }, d: { es: "Recomendada", en: "Recommended" } },
      { id: "maxima", t: { es: "Máxima", en: "Maximum" }, d: { es: "Original", en: "Original" } },
    ] satisfies { id: string; t: Txt; d: Txt }[],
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
      { t: { es: "Recibe tu regalo", en: "Get your gift" }, d: { es: "Cupones de descuento de Revivi, Car Injury Clinic y Pedro Lira El Señor de las Casas, más el curso introductorio. Te los mandamos por mensaje.", en: "Discount coupons from Revivi, Car Injury Clinic and Pedro Lira El Señor de las Casas, plus the intro course. We send them to you by message." } },
    ] satisfies { t: Txt; d: Txt }[],
    nota: {
      es: "Si tu perfil es privado, mándanos una captura de tu publicación en el mensaje.",
      en: "If your profile is private, send us a screenshot of your post in the message.",
    } satisfies Txt,
  },

  fotos: medidas.map(([w, h], i) => {
    const n = String(i + 1).padStart(3, "0");
    return { n, src: `/fotos-evento/g/${n}.jpg`, mini: `/fotos-evento/m/${n}.webp`, orig: `/fotos-evento/o/${n}.jpg`, w, h };
  }),
} as const;
