/**
 * ═══════════════════════════════════════════════════════════════════════════
 * /events — la lista de eventos de Emprende180
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Pedida el 14-12-2026: "un apartado de eventos, en el footer y en el
 * navegador; eventos, y event en inglés". La ruta va en inglés como las
 * demás (/programs, /resources, /about): /events.
 *
 * Cada evento es una tarjeta con su foto y un enlace a su página de fotos.
 * Para añadir uno: su entrada aquí, la más nueva PRIMERO. Solo datos reales:
 * nada de lugares, horarios ni cifras que nadie haya confirmado.
 */
import type { Txt } from "@i18n/idioma";

export const eventosCopy = {
  aria: { es: "Eventos de Emprende180", en: "Entrepreneur180 events" } satisfies Txt,
  kicker: { es: "Eventos", en: "Events" } satisfies Txt,
  titulo: { es: "Lo que vivimos", en: "What we lived" } satisfies Txt,
  remate: { es: "en comunidad", en: "as a community" } satisfies Txt,
  texto: {
    es: "Los encuentros de la comunidad Emprende180. Entra a cada evento para ver y descargar tus fotos.",
    en: "The Entrepreneur180 community gatherings. Open each event to see and download your photos.",
  } satisfies Txt,
  tituloSeo: { es: "Eventos", en: "Events" } satisfies Txt,
  descripcion: {
    es: "Los eventos de la comunidad Emprende180 y las fotos de cada uno.",
    en: "Entrepreneur180 community events and the photos from each one.",
  } satisfies Txt,
  pasados: { es: "Eventos anteriores", en: "Past events" } satisfies Txt,
  verFotos: { es: "Ver y descargar las fotos", en: "See and download the photos" } satisfies Txt,
};

export const eventos = [
  {
    nombre: "Latin Glam Night",
    fecha: { es: "Sábado 12 de diciembre de 2026", en: "Saturday, December 12, 2026" } satisfies Txt,
    resumen: {
      es: "Nuestra noche glam con la comunidad. Ya están las fotos: descarga la tuya con el marco del evento.",
      en: "Our glam night with the community. The photos are ready: download yours with the event frame.",
    } satisfies Txt,
    fotos: 613,
    href: "/event-latin-glam-night",
    /* La foto del grupo frente al backdrop (14-12-2026), la misma del fondo
       de la portada del evento. */
    portada: { src: "/fotos-evento/portada-1200.webp", srcset: "/fotos-evento/portada-800.webp 800w, /fotos-evento/portada-1200.webp 1200w, /fotos-evento/portada-2000.webp 2000w", ancho: 2000, alto: 1436, posicion: "45% 40%" },
  },
] as const;
