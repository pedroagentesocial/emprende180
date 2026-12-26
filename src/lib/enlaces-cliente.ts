/**
 * Lo mismo que `@lib/enlaces`, pero en el navegador: el idioma cambia sin
 * recargar (y la preferencia guardada manda sobre lo que mandó el servidor),
 * así que los enlaces tienen que seguir al `lang` del `<html>`.
 */
import { EVENTO_IDIOMA } from "@i18n/idioma";

/** Deja el enlace en el idioma que se está viendo. El selector (`hreflang`) no se toca. */
function ajustar(a: HTMLAnchorElement): void {
  const href = a.getAttribute("href") || "";
  if (!/^\/(?!\/|(?:api|student)(?:\/|$))/.test(href) || a.hasAttribute("hreflang")) return;
  const url = new URL(href, location.origin);
  if (/\.[a-z0-9]+$/i.test(url.pathname)) return;
  if (url.hash && url.pathname === location.pathname) {
    // Ancla de esta misma página: con otra query el navegador la recargaría.
    url.search = location.search;
  } else {
    url.searchParams.set("lang", document.documentElement.lang === "en" ? "en" : "es");
  }
  const nuevo = url.pathname + url.search + url.hash;
  if (nuevo !== href) a.setAttribute("href", nuevo);
}

const todos = () => document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach(ajustar);

window.addEventListener(EVENTO_IDIOMA, todos);
todos();

/* Los enlaces que React pinta después se ajustan justo antes de seguirlos. */
document.addEventListener(
  "click",
  (e) => {
    const a = e.target instanceof Element ? e.target.closest("a") : null;
    if (a) ajustar(a);
  },
  true,
);
