import { contacto, sitio } from "@config/curso.config";
import { etiquetaComoNosConocio } from "@config/register.config";
import { correoMarca, type CorreoMarca } from "@lib/correo";
import type { Signup } from "@lib/data";
import type { Idioma } from "@i18n/idioma";
import { ghlApiConfigurada, guardarContactoGhl } from "@lib/ghlApi";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * LO QUE PASA DESPUÉS DE GUARDAR UN REGISTRO DE /register
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Tres salidas, y ninguna puede tumbar el registro: cuando se llaman, la
 * persona YA está en la base y el admin ya la ve. Si una falla, queda anotado
 * en la fila (`enviado_ghl`, `enviado_correo`).
 *
 *   1. GHL — el contacto entra al CRM con sus etiquetas.
 *   2. Correo a la persona — la confirmación del registro.
 *   3. Aviso interno — a NOTIFY_EMAIL_TO, para enterarse en el momento.
 */

// ─── 1 · GoHighLevel ─────────────────────────────────────────────────────────

/**
 * ⚠️ UN WEBHOOK PROPIO SI LO HAY, EL DE LA LANDING SI NO. Con
 * `GHL_REGISTRO_WEBHOOK_URL` el registro puede tener su propio workflow en
 * GHL. Sin él, entra por `GHL_WEBHOOK_URL` y se distingue por la etiqueta
 * `registro`.
 */
const webhookRegistro = (): string | null =>
  import.meta.env.GHL_REGISTRO_WEBHOOK_URL || import.meta.env.GHL_WEBHOOK_URL || null;

export const ghlRegistroConectado = (): boolean => ghlApiConfigurada() || !!webhookRegistro();

/** El cuerpo que recibe GHL. */
export function payloadGhl(s: Signup) {
  const [nombre, ...resto] = s.name.trim().split(/\s+/);
  return {
    first_name: nombre ?? s.name,
    last_name: resto.join(" ") || undefined,
    name: s.name,
    email: s.email,
    phone: s.phone,
    source: `emprende180.com · registro · ${s.source}`,
    tags: [
      "emprende180",
      "registro",
      `como-nos-conocio:${s.source}`,
      /* ⚠️ LA ETIQUETA DE MARKETING ES LA QUE MANDA EN GHL. Los workflows de
         promoción tienen que filtrar por `acepta-marketing`; a quien no lo
         marcó solo se le escribe sobre su registro. */
      s.marketing ? "acepta-marketing" : "sin-marketing",
    ],
    como_nos_conocio: etiquetaComoNosConocio(s.source),
    idioma: s.language,
    /* La prueba de los consentimientos: qué aceptó, cuándo y desde qué IP. */
    acepta_marketing: s.marketing,
    acepta_privacidad_terminos: s.legal,
    consentimiento_fecha: s.updatedAt.toISOString(),
    ip_consentimiento: s.ip ?? undefined,
    portal_id: s.id,
  };
}

/** Devuelve `true` solo si GHL aceptó el contacto. Nunca lanza. */
export async function enviarRegistroAGhl(s: Signup): Promise<boolean> {
  /* Con token de GHL va por la API (no cobra por registro): ver `ghlApi.ts`.
     El rastro del consentimiento queda como nota en la ficha. */
  if (ghlApiConfigurada()) {
    const p = payloadGhl(s);
    return guardarContactoGhl(
      {
        email: p.email,
        name: p.name,
        phone: p.phone,
        source: p.source,
        tags: p.tags,
        nota: [
          "Registro web (emprende180.com/register)",
          `Cómo nos conoció: ${p.como_nos_conocio}`,
          `Idioma: ${p.idioma}`,
          `Acepta marketing (correos, llamadas y SMS): ${p.acepta_marketing ? "sí" : "no"}`,
          `Acepta privacidad y términos: ${p.acepta_privacidad_terminos ? "sí" : "no"}`,
          `Fecha del consentimiento: ${p.consentimiento_fecha}`,
          p.ip_consentimiento ? `IP: ${p.ip_consentimiento}` : "",
          `Id en el portal: ${p.portal_id}`,
        ]
          .filter(Boolean)
          .join("\n"),
      },
      "registro",
    );
  }
  const url = webhookRegistro();
  if (!url) return false;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadGhl(s)),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      const texto = (await r.text().catch(() => "")).slice(0, 300);
      console.error(`[registro] GHL respondió ${r.status}: ${texto}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[registro] No se pudo llamar a GHL:", error);
    return false;
  }
}

// ─── 2 · El correo a la persona ──────────────────────────────────────────────

export const plantillaRegistro: Record<Idioma, (nombre: string) => CorreoMarca> = {
  es: (n) => ({
    lang: "es",
    asunto: `${n}, tu registro en Emprende180 está confirmado`,
    preheader: "Gracias por registrarte. Te contactamos muy pronto.",
    saludo: `Hola, ${n}:`,
    parrafos: [
      "Gracias por registrarte. Ya tenemos tus datos y alguien del equipo te va a contactar en persona para contarte cómo se entra en la comunidad de Embajadores de Emprende180.",
      "Emprende180 es un programa de 90 días para construir un negocio propio con método, constancia y acompañamiento real. Solo 2 horas al día. Sin inversión inicial.",
      "Si quieres adelantarte, responde a este correo y cuéntanos qué te gustaría saber.",
    ],
    cta: { texto: "Ver cómo funciona", url: `${sitio.url}/programs` },
    porQue:
      "Recibes este correo porque te registraste en emprende180.com. Si no fuiste tú, ignóralo: no te volveremos a escribir.",
  }),
  en: (n) => ({
    lang: "en",
    asunto: `${n}, your Entrepreneur180 registration is confirmed`,
    preheader: "Thanks for signing up. We'll be in touch very soon.",
    saludo: `Hi ${n},`,
    parrafos: [
      "Thanks for signing up. We have your details, and someone from the team will reach out personally to explain how to join the Entrepreneur180 Ambassador community.",
      "Entrepreneur180 is a 90-day program to build a business of your own, with method, consistency and real support. Just 2 hours a day. No upfront investment.",
      "If you'd like to get ahead, reply to this email and tell us what you'd like to know.",
    ],
    cta: { texto: "See how it works", url: `${sitio.url}/programs` },
    porQue:
      "You are receiving this email because you signed up on emprende180.com. If that was not you, ignore it: we will not write again.",
  }),
};

/**
 * Manda la confirmación y el aviso interno. Devuelve si salió la confirmación.
 *
 * Sin Resend configurado no manda nada y devuelve `false`: en localhost el
 * correo se mira en `/dev/correo?tipo=registro`.
 */
export async function enviarCorreosRegistro(s: Signup, repetido: boolean): Promise<boolean> {
  const apiKey = import.meta.env.RESEND_API_KEY;
  const from = import.meta.env.NOTIFY_EMAIL_FROM;
  const to = import.meta.env.NOTIFY_EMAIL_TO;
  if (!apiKey || !from) {
    console.warn("[registro] Sin RESEND_API_KEY / NOTIFY_EMAIL_FROM: no sale ningún correo.");
    return false;
  }
  /* ⚠️ UN SEGUNDO REGISTRO NO MANDA UN SEGUNDO CORREO. */
  if (repetido) return s.sentEmail;

  const remitente = (l: Idioma) => (from.includes("<") ? from : `${sitio.nombre[l]} <${from}>`);
  const enviar = (cuerpo: Record<string, unknown>) =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(8000),
    });

  const plantilla = plantillaRegistro[s.language](s.name.split(/\s+/)[0] || s.name);
  const correo = correoMarca(plantilla);

  const [confirmacion] = await Promise.allSettled([
    enviar({
      from: remitente(s.language),
      to: [s.email],
      reply_to: contacto.email,
      subject: plantilla.asunto,
      html: correo.html,
      text: correo.text,
    }),
    to
      ? enviar({
          from: remitente("es"),
          to: [to],
          reply_to: s.email,
          subject: `Nuevo registro — ${s.name} · ${s.phone}`,
          text: [
            `Nombre:          ${s.name}`,
            `Email:           ${s.email}`,
            `Tel:             ${s.phone}`,
            `Cómo nos conoció: ${etiquetaComoNosConocio(s.source)}`,
            `Marketing:       ${s.marketing ? "SÍ aceptó" : "NO aceptó"}`,
            `Idioma:          ${s.language}`,
            `Fecha:           ${s.createdAt.toISOString()}`,
            ``,
            `Ver y convertir en alumno o agente: ${sitio.url}/student/leads`,
          ].join("\n"),
        })
      : Promise.resolve(null),
  ]);

  if (confirmacion.status === "rejected") {
    console.error("[registro] Error al mandar la confirmación:", confirmacion.reason);
    return false;
  }
  if (!confirmacion.value.ok) {
    console.error("[registro] Resend rechazó la confirmación:", await confirmacion.value.text().catch(() => ""));
    return false;
  }
  return true;
}
