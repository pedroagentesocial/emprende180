import type { APIRoute } from "astro";
import { correoMarca } from "@lib/correo";
import { plantillasCorreo } from "@lib/correoPlantillas";
import { plantillaRegistro, avisoRegistro, avisoLead } from "@lib/register";
import type { Idioma } from "@i18n/idioma";

export const prerender = false;

/**
 * GET /dev/correo?tipo=informes|lista|minicurso|registro&lang=es|en&formato=html|text
 *
 * Vista previa de los correos que salen de `/api/lead`, SOLO en desarrollo:
 * en producción responde 404 y no existe. Sirve para mirar la plantilla en
 * el navegador sin mandar un correo de verdad ni tener Resend configurado.
 */
export const GET: APIRoute = ({ url }) => {
  if (!import.meta.env.DEV) return new Response(null, { status: 404 });

  const tipo = url.searchParams.get("tipo") ?? "informes";
  /* ?tipo=aviso — el aviso interno de un registro, con datos de mentira. */
  if (tipo === "aviso") {
    const aviso = avisoRegistro({
      id: "demo",
      name: "Ana María López",
      email: "ana@example.com",
      phone: "(555) 555-0101",
      source: "instagram",
      marketing: true,
      legal: true,
      language: "es",
      createdAt: new Date(),
    } as unknown as Parameters<typeof avisoRegistro>[0]);
    return new Response(url.searchParams.get("formato") === "text" ? aviso.text : aviso.html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  /* ?tipo=aviso-lead&origen=lista|guias|informes|hero — el aviso interno de
     los formularios de la portada, con datos de mentira. */
  if (tipo === "aviso-lead") {
    const origen = url.searchParams.get("origen") ?? "lista";
    const aviso = avisoLead({
      nombre: "Ana María López",
      email: "ana@example.com",
      telefono: origen === "lista" || origen === "guias" ? undefined : "(555) 555-0101",
      origen,
      idioma: "en",
      recomendadoPor: origen === "informes" ? "Pedro Lira" : undefined,
      cupon: origen === "hero" ? "GLAM10 (10 % de descuento)" : undefined,
      referer: "https://www.emprende180.com/?lang=en",
      fecha: new Date(),
      asunto: `Nuevo lead — ${origen} · Ana María López`,
    });
    return new Response(url.searchParams.get("formato") === "text" ? aviso.text : aviso.html, {
      headers: { "Content-Type": "text/html; charset=utf-8", "X-Asunto": encodeURIComponent(aviso.asunto) },
    });
  }
  const lang: Idioma = url.searchParams.get("lang") === "en" ? "en" : "es";
  const formato = url.searchParams.get("formato") ?? "html";
  const grupo =
    tipo === "registro"
      ? plantillaRegistro
      : plantillasCorreo[tipo as keyof typeof plantillasCorreo];
  if (!grupo) return new Response("tipo desconocido", { status: 400 });

  const plantilla = grupo[lang]("Ana María");
  const correo = correoMarca(plantilla);
  return new Response(formato === "text" ? correo.text : correo.html, {
    headers: {
      "Content-Type": `${formato === "text" ? "text/plain" : "text/html"}; charset=utf-8`,
      "X-Asunto": encodeURIComponent(plantilla.asunto),
    },
  });
};
