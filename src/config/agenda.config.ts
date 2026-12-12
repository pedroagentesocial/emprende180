/**
 * ─── /agenda · EL CALENDARIO DE GHL ─────────────────────────────────────────
 *
 * Pedido de Pedro el 10-12-2026: un calendario "como los de Calendly" para que
 * la gente agende una cita. Se decidió hacerlo con GHL y no uno propio: GHL ya
 * es donde viven los contactos, y su calendario trae recordatorios, sincroniza
 * con Google/Outlook y crea el contacto solo.
 *
 * EL ENLACE: el calendario "Emprende180 · Agenda una llamada" de la subcuenta
 * Emprende180 Headquarters (llamada telefónica de 15 min con Andres Gomez,
 * lun-sáb 9:00-17:00 hora de Utah). Es público, por eso vive aquí.
 * `PUBLIC_GHL_AGENDA_URL` en Vercel, si existe, lo reemplaza sin tocar código.
 * Sin ningún enlace válido, /agenda enseña el correo y la dirección, y el pie
 * no la anuncia.
 */
import type { Txt } from "@i18n/idioma";

/** Cambiado el 11-12-2026 por el que mandó Pedro (antes: v0yyjsjqiiZ6rxeR9dQk, del 10-12). */
export const AGENDA_GHL_POR_DEFECTO =
  "https://api.emprende180.com/widget/booking/uZuksQw1zHXknZUgiht2";

/**
 * El enlace del calendario, o `null` si no hay o no es https.
 * Solo se acepta https: va dentro de un iframe en nuestra página.
 */
export function urlAgenda(): string | null {
  const crudo = String(import.meta.env.PUBLIC_GHL_AGENDA_URL || AGENDA_GHL_POR_DEFECTO).trim();
  if (!crudo) return null;
  try {
    const u = new URL(crudo);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export const agenda = {
  paginaTitulo: { es: "Agenda una cita", en: "Book a meeting" } satisfies Txt,
  descripcion: {
    es: "Elige el día y la hora que te queden y agenda una cita con el equipo de Emprende180.",
    en: "Pick the day and time that work for you and book a meeting with the Entrepreneur180 team.",
  } satisfies Txt,
  aria: { es: "Agenda una cita", en: "Book a meeting" } satisfies Txt,
  kicker: { es: "Agenda", en: "Schedule" } satisfies Txt,
  titulo: { es: "Agenda una cita", en: "Book a meeting" } satisfies Txt,
  remate: { es: "a la hora que te quede.", en: "at a time that works for you." } satisfies Txt,
  texto: {
    es: "Elige el día y la hora en el calendario. Te llega la confirmación por correo y un recordatorio antes de la cita.",
    en: "Pick a day and time on the calendar. You'll get a confirmation by email and a reminder before the meeting.",
  } satisfies Txt,
  calendarioTitulo: { es: "Calendario para agendar una cita", en: "Calendar to book a meeting" } satisfies Txt,
  /* Lo que se ve mientras no hay calendario conectado. */
  sinCalendario: {
    titulo: { es: "El calendario llega muy pronto", en: "The calendar is coming soon" } satisfies Txt,
    texto: {
      es: "Mientras, escríbenos y te proponemos un día y una hora.",
      en: "In the meantime, email us and we'll suggest a day and time.",
    } satisfies Txt,
  },
  /** El texto del enlace en el pie, junto a "Cómo llegar". */
  enlacePie: { es: "Agenda una cita", en: "Book a meeting" } satisfies Txt,
} as const;
