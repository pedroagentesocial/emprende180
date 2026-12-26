/**
 * Cada página enlaza a las demás EN SU IDIOMA (`?lang=es` o `?lang=en`).
 *
 * El canonical y el sitemap declaran las direcciones con `?lang=`, pero los
 * componentes escriben la ruta pelada: ningún enlace llevaba a las direcciones
 * que le pedimos a Google que guarde. Se corrige aquí, al servir la página.
 *
 * El área privada no se toca, y `/student` tampoco como destino.
 */
import { resolverIdiomaServidor } from "@i18n/idioma";

/** Los <script>, <style> y comentarios se reconocen solo para saltárselos. */
const TROZOS =
  /<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<a\s(?:"[^"]*"|'[^']*'|[^'">])*>/gi;

/** Aplica `cambio` al href de cada <a> interno de una respuesta HTML. */
async function conEnlaces(response: Response, cambio: (href: string) => string): Promise<Response> {
  if (!response.body || !(response.headers.get("content-type") || "").includes("text/html")) return response;
  const html = (await response.text()).replace(TROZOS, (trozo) =>
    /^<a\s/i.test(trozo) && !/\shreflang=/i.test(trozo)
      ? trozo.replace(/(\shref=")([^"]*)"/i, (_, antes: string, href: string) => `${antes}${cambio(href)}"`)
      : trozo,
  );
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}

/** Separa ruta, query y ancla. `null` si no es una página de este sitio. */
function partir(href: string): { ruta: string; query: string; ancla: string } | null {
  const m = /^(\/(?!\/)[^?#]*)(\?[^#]*)?(#.*)?$/.exec(href);
  // Fuera la API y los archivos (.pdf, .jpg…): no tienen idioma.
  if (!m || /^\/(api|student)(\/|$)/.test(m[1]) || /\.[a-z0-9]+$/i.test(m[1])) return null;
  return { ruta: m[1], query: m[2] || "", ancla: m[3] || "" };
}

const conLang = (query: string, lang: string) =>
  /[?&;]lang=/.test(query) ? query : query ? `${query}&amp;lang=${lang}` : `?lang=${lang}`;

export async function enlacesEnSuIdioma(response: Response, request: Request, url: URL): Promise<Response> {
  if (/^\/(student|login|dev|api)(\/|$)/.test(url.pathname)) return response;
  const lang = resolverIdiomaServidor(url, request.headers.get("accept-language"));
  return conEnlaces(response, (href) => {
    const p = partir(href);
    return p ? p.ruta + conLang(p.query, lang) + p.ancla : href;
  });
}
