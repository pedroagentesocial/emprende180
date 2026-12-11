import type { APIRoute } from "astro";
import { repo } from "@lib/data";
import { canAdminister } from "@lib/permissions";
import { etiquetaComoNosConocio, etiquetaFormulario } from "@config/register.config";

export const prerender = false;

/**
 * GET /student/leads.csv — la lista de /register para abrir en Excel. Solo el
 * admin; el middleware ya exige sesión por estar bajo `/student`. Respeta la
 * vista (`ver`) y la búsqueda (`q`) de la pantalla.
 *
 * ⚠️ CADA CELDA SE NEUTRALIZA. Un nombre que empieza por `=` es una fórmula al
 * abrirlo en Excel (inyección CSV). Se le antepone un apóstrofo. El `+` de un
 * teléfono no se toca: "+1 385…" es un número, no una fórmula.
 */
const celda = (v: unknown): string => {
  let s = String(v ?? "");
  if (/^[=@\t\r]/.test(s) || /^[+-][^\d\s(]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export const GET: APIRoute = async ({ locals, url }) => {
  if (!canAdminister(locals.student)) return new Response(null, { status: 404 });

  const ver = url.searchParams.get("ver");
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const lista = await repo().listSignups({
    search: q || undefined,
    status: ver === "convertidos" ? "converted" : ver === "todos" ? undefined : "pending",
  });

  const filas = [
    ["Nombre", "Email", "Teléfono", "Cómo nos conoció", "Formulario", "Acepta marketing", "Acepta privacidad y términos", "Idioma", "En GHL", "Correo enviado", "Estado", "Registrado", "IP"],
    ...lista.map((s) => [
      s.name,
      s.email,
      s.phone,
      etiquetaComoNosConocio(s.source),
      etiquetaFormulario(s.form),
      s.marketing ? "sí" : "no",
      s.legal ? "sí" : "no",
      s.language,
      s.sentToGhl ? "sí" : "no",
      s.sentEmail ? "sí" : "no",
      s.studentId ? "con cuenta" : "lead",
      s.createdAt.toISOString(),
      s.ip ?? "",
    ]),
  ];

  /* El BOM es lo que hace que Excel lea bien las tildes. */
  const cuerpo = "﻿" + filas.map((f) => f.map(celda).join(",")).join("\r\n");
  return new Response(cuerpo, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${ver ?? "pendientes"}.csv"`,
      "Cache-Control": "no-store",
    },
  });
};
