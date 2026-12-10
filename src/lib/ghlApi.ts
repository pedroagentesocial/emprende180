/**
 * ═══════════════════════════════════════════════════════════════════════════
 * GOHIGHLEVEL POR API — crear o actualizar el contacto sin webhook
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * ⚠️ POR QUÉ EXISTE, DESDE EL 10-12-2026. El disparador "Inbound Webhook" de
 * los workflows de GHL es premium y cobra por ejecución. Pedro pidió "otra
 * forma": la API de contactos v2 no cobra por llamada. Hace falta un token de
 * Private Integration de la subcuenta (Settings → Private Integrations, con
 * permiso de contactos) en `GHL_API_TOKEN`, y el id de la subcuenta en
 * `GHL_LOCATION_ID`.
 *
 * Con los dos puestos, el registro, los formularios de la landing y los avisos
 * de alumnos van por aquí. Sin ellos, cada uno sigue con su webhook, si lo
 * tiene. Ningún llamador lanza por culpa de GHL: todo devuelve `false` y deja
 * el motivo en el log.
 *
 * ⚠️ LAS ETIQUETAS VAN APARTE, CON /tags, Y NO EN EL upsert. El upsert puede
 * dejar las etiquetas del contacto como se le mandan, y a alguien que ya
 * estaba en GHL con las suyas se las borraría. /tags solo añade (y DELETE
 * /tags solo quita las que se le dicen).
 */

const leer = (nombre: string): string | undefined => {
  const v = (import.meta.env as Record<string, string | undefined>)[nombre]?.trim();
  return v ? v : undefined;
};

/** `true` si hay token y subcuenta: entonces se usa la API y no los webhooks. */
export const ghlApiConfigurada = (): boolean => !!(leer("GHL_API_TOKEN") && leer("GHL_LOCATION_ID"));

/** Base de la API. Solo cambia en pruebas, para apuntar a un GHL simulado. */
const base = () => (leer("GHL_API_BASE") ?? "https://services.leadconnectorhq.com").replace(/\/$/, "");

function llamar(metodo: "POST" | "DELETE", ruta: string, cuerpo: unknown): Promise<Response> {
  return fetch(`${base()}${ruta}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${leer("GHL_API_TOKEN")}`,
      Version: "2021-07-28",
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(8000),
  });
}

export interface ContactoGhl {
  email: string;
  name?: string | null;
  phone?: string | null;
  source?: string;
  /** Etiquetas a sumar. */
  tags?: string[];
  /** Etiquetas a quitar, si las tiene (p. ej. `portal-activo` en una baja). */
  quitarTags?: string[];
  /** Una nota en la ficha: el rastro del consentimiento, quién lo dio de alta… */
  nota?: string;
}

/**
 * Crea o actualiza el contacto (por correo) y le aplica etiquetas y nota.
 *
 * Devuelve `true` si el contacto quedó creado o actualizado. Las etiquetas y la
 * nota son extra: si fallan se dice en el log pero no cuenta como fallo,
 * porque el contacto ya está en el CRM. Nunca lanza.
 */
export async function guardarContactoGhl(c: ContactoGhl, etiquetaLog: string): Promise<boolean> {
  if (!ghlApiConfigurada()) return false;
  const [nombre, ...resto] = (c.name ?? "").trim().split(/\s+/).filter(Boolean);
  try {
    const r = await llamar("POST", "/contacts/upsert", {
      locationId: leer("GHL_LOCATION_ID"),
      email: c.email.toLowerCase(),
      ...(c.name ? { name: c.name.trim(), firstName: nombre, lastName: resto.join(" ") || undefined } : {}),
      ...(c.phone ? { phone: c.phone } : {}),
      ...(c.source ? { source: c.source } : {}),
    });
    if (!r.ok) {
      console.error(`[${etiquetaLog}] GHL (API) respondió ${r.status}: ${(await r.text().catch(() => "")).slice(0, 300)}`);
      return false;
    }
    const id = ((await r.json().catch(() => ({}))) as { contact?: { id?: string } }).contact?.id;
    if (!id) {
      console.error(`[${etiquetaLog}] GHL (API) no devolvió el id del contacto`);
      return true;
    }
    const extra: [string, Promise<Response>][] = [];
    if (c.tags?.length) extra.push(["las etiquetas", llamar("POST", `/contacts/${id}/tags`, { tags: c.tags })]);
    if (c.quitarTags?.length) extra.push(["quitar etiquetas", llamar("DELETE", `/contacts/${id}/tags`, { tags: c.quitarTags })]);
    if (c.nota) extra.push(["la nota", llamar("POST", `/contacts/${id}/notes`, { body: c.nota })]);
    const res = await Promise.allSettled(extra.map(([, p]) => p));
    res.forEach((x, k) => {
      const que = extra[k]![0];
      if (x.status === "rejected") console.error(`[${etiquetaLog}] GHL (API) falló en ${que}:`, x.reason);
      else if (!x.value.ok) console.error(`[${etiquetaLog}] GHL (API) falló en ${que}: ${x.value.status}`);
    });
    return true;
  } catch (e) {
    console.error(`[${etiquetaLog}] GHL (API) no respondió:`, e instanceof Error ? e.message : e);
    return false;
  }
}
