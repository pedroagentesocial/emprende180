import type { APIRoute } from "astro";
import { z } from "zod";
import { repo } from "@lib/data";
import { consume, clientIp } from "@lib/rateLimit";
import { VALORES_COMO_NOS_CONOCIO } from "@config/register.config";
import { enviarRegistroAGhl, enviarCorreosRegistro } from "@lib/register";

export const prerender = false;

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * POST /api/register — el registro desde /register
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Orden: límite por IP → validación → robot → GUARDAR → GHL y correos.
 *
 * ⚠️ GUARDAR VA PRIMERO Y ES LO ÚNICO QUE PUEDE DAR ERROR. Después de guardar,
 * el registro existe y el admin lo ve; si GHL o Resend fallan, la persona ve
 * éxito igual y la fila queda marcada.
 *
 * ⚠️ NO CREA CUENTA. Eso lo decide el admin desde /student/leads.
 *
 * ⚠️ EL LÍMITE POR IP ESTÁ ALTO A PROPÓSITO: en un evento o una oficina,
 * veinte personas se registran desde el mismo wifi en diez minutos.
 */

const schema = z.object({
  nombre: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  telefono: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v.replace(/\D/g, "").length >= 7, "telefono"),
  comoNosConocio: z.enum(VALORES_COMO_NOS_CONOCIO),
  marketing: z.boolean().default(false),
  /* Obligatorio: sin aceptar privacidad y términos no hay registro. */
  legal: z.literal(true),
  idioma: z.enum(["es", "en"]).default("es"),
  /* Qué formulario: la página /register o El primer paso de la portada. */
  formulario: z.enum(["register", "inicio"]).catch("register").default("register"),
  /* Trampa para robots. */
  empresa: z.string().max(200).optional().default(""),
});

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = clientIp(request, clientAddress);
  if (!consume(`register:${ip}`, 60, 10 * 60 * 1000).allowed) {
    return json({ ok: false, error: "limite" }, 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "peticion" }, 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const campo = parsed.error.issues[0]?.path[0];
    return json({ ok: false, error: "campo", campo: String(campo ?? "") }, 400);
  }
  const d = parsed.data;
  if (d.empresa.trim()) return json({ ok: true }, 200);

  const r = repo();
  let guardado;
  try {
    guardado = await r.saveSignup({
      name: d.nombre,
      email: d.email,
      phone: d.telefono,
      source: d.comoNosConocio,
      marketing: d.marketing,
      legal: d.legal,
      language: d.idioma,
      ip,
      userAgent: (request.headers.get("user-agent") ?? "").slice(0, 200) || null,
      form: d.formulario,
    });
  } catch (error) {
    console.error("[registro] No se pudo guardar:", error instanceof Error ? error.message : error);
    return json({ ok: false, error: "servidor" }, 500);
  }

  const { signup, repeated } = guardado;
  console.log("REGISTRO", JSON.stringify({ id: signup.id, repetido: repeated }));

  /* Con `await`: en Vercel, lo que queda pendiente al responder puede no
     llegar a salir. Los dos tienen tope de 8 s y corren a la vez. */
  const [ghl, correo] = await Promise.all([
    enviarRegistroAGhl(signup),
    enviarCorreosRegistro(signup, repeated),
  ]);
  await r
    .markSignupDelivery(signup.id, { ghl: ghl || signup.sentToGhl, email: correo })
    .catch((e) => console.error("[registro] No se pudo anotar la entrega:", e));

  return json({ ok: true }, 200);
};

export const ALL: APIRoute = () =>
  new Response(null, { status: 405, headers: { Allow: "POST" } });
