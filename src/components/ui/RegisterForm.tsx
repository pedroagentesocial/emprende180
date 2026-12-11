import { useId, useState } from "react";
import { legalConfig } from "@config/legal.config";
import {
  registro,
  consentimientosRegistro as c,
  COMO_NOS_CONOCIO,
} from "@config/register.config";
import type { Idioma } from "@i18n/idioma";
import { useIdioma } from "@i18n/react";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * EL REGISTRO — /register
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Cuatro campos y dos casillas. Se llega muchas veces escaneando un QR con el
 * teléfono en la mano: cada campo de más es alguien que no termina.
 *
 * ⚠️ NO CREA CUENTA. Es un lead: se guarda, va a GHL y recibe un correo. La
 * cuenta (alumno o agente) la crea el admin desde /student/leads. Por eso no
 * es `RegistroForm`, que sí crea cuenta y abre sesión.
 *
 * ⚠️ LAS DOS CASILLAS SON INDEPENDIENTES Y NINGUNA VIENE MARCADA. Marketing es
 * opcional; privacidad y términos, obligatoria. El botón solo se habilita con
 * la segunda.
 */

type Campo = "nombre" | "email" | "telefono" | "comoNosConocio" | "legal";

const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

/* `origen` dice de dónde vino: /register o la portada. Va a GA4 y, desde el
   11-12-2026, también a Registros. Los dos guardan igual, con el mismo aviso. */
export function RegisterForm({ lang: inicial, origen = "register" }: { lang?: Idioma; origen?: string }) {
  const { lang, t } = useIdioma(inicial);
  const baseId = useId();
  const id = (k: string) => `${baseId}-${k}`;
  const esp = (es: string, en: string) => (lang === "en" ? en : es);

  const [como, setComo] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [legal, setLegal] = useState(false);
  const [errores, setErrores] = useState<Partial<Record<Campo, boolean>>>({});
  const [estado, setEstado] = useState<"inactivo" | "enviando" | "listo">("inactivo");
  const [fallo, setFallo] = useState("");

  const claseInput = (k: Campo) =>
    [
      "min-h-12 w-full rounded-lg border px-4 py-3 text-base",
      "bg-surface text-ink placeholder:text-ink-subtle",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
      errores[k] ? "border-error-500" : "border-line-strong",
    ].join(" ");
  const etiqueta =
    "absolute left-3 top-0 z-10 -translate-y-1/2 bg-surface px-1.5 text-xs font-bold text-ink";
  const ayudaError = "mt-1.5 text-sm font-medium text-error-500";

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFallo("");
    const datos = new FormData(e.currentTarget);
    const v = (k: string) => String(datos.get(k) ?? "").trim();
    const cuerpo = {
      nombre: v("nombre"),
      email: v("email").toLowerCase(),
      telefono: v("telefono"),
      comoNosConocio: como,
      marketing,
      legal,
      idioma: lang,
      empresa: v("empresa"),
      formulario: origen === "inicio" ? "inicio" : "register",
    };

    const malo: Partial<Record<Campo, boolean>> = {
      nombre: cuerpo.nombre.length < 2,
      email: !CORREO.test(cuerpo.email),
      telefono: cuerpo.telefono.replace(/\D/g, "").length < 7,
      comoNosConocio: !como,
      legal: !legal,
    };
    setErrores(malo);
    if (Object.values(malo).some(Boolean)) return;

    setEstado("enviando");
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !r.ok) {
        setEstado("inactivo");
        if (r.error === "campo" && r.campo) setErrores({ [r.campo as Campo]: true });
        setFallo(
          res.status === 429
            ? esp(
                "Demasiados intentos desde esta red. Espera unos minutos.",
                "Too many attempts from this network. Wait a few minutes.",
              )
            : r.error === "campo"
              ? esp("Revisa los datos marcados en rojo.", "Check the fields marked in red.")
              : esp(
                  "No pudimos guardar tu registro. Inténtalo otra vez.",
                  "We couldn't save your sign-up. Please try again.",
                ),
        );
        return;
      }
      setEstado("listo");
      /* Para GA4: el mismo evento que usa la landing. */
      (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.(
        "event",
        "generate_lead",
        { form_origin: origen },
      );
    } catch {
      setEstado("inactivo");
      setFallo(esp("No hay conexión. Revísala y vuelve a intentarlo.", "No connection. Check it and try again."));
    }
  }

  if (estado === "listo") {
    return (
      <div role="status" className="rounded-2xl border border-secondary-300 bg-secondary-50 p-7 text-center">
        <span
          aria-hidden="true"
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-secondary-600 text-white"
        >
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h2 className="mt-4 text-2xl font-bold tracking-[-0.02em] text-ink">{t(registro.exito.titulo)}</h2>
        <p className="mt-2 text-pretty text-ink-muted">{t(registro.exito.texto)}</p>
      </div>
    );
  }

  const redes = COMO_NOS_CONOCIO.filter((o) => o.grupo === "redes");
  const otros = COMO_NOS_CONOCIO.filter((o) => o.grupo === "otros");

  return (
    <form onSubmit={enviar} noValidate className="w-full">
      <div aria-hidden="true" className="absolute -left-[9999px] size-0 overflow-hidden">
        <label htmlFor={id("empresa")}>No rellenar este campo</label>
        <input id={id("empresa")} name="empresa" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="relative">
        <label htmlFor={id("nombre")} className={etiqueta}>
          {esp("Nombre completo", "Full name")}
        </label>
        <input
          id={id("nombre")}
          name="nombre"
          type="text"
          autoComplete="name"
          aria-invalid={errores.nombre || undefined}
          aria-describedby={errores.nombre ? id("nombre-e") : undefined}
          className={claseInput("nombre")}
        />
        {errores.nombre && (
          <p id={id("nombre-e")} className={ayudaError}>
            {esp("Escribe tu nombre.", "Enter your name.")}
          </p>
        )}
      </div>

      <div className="relative mt-5">
        <label htmlFor={id("email")} className={etiqueta}>
          {esp("Correo electrónico", "Email address")}
        </label>
        <input
          id={id("email")}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={errores.email || undefined}
          aria-describedby={errores.email ? id("email-e") : undefined}
          className={claseInput("email")}
        />
        {errores.email && (
          <p id={id("email-e")} className={ayudaError}>
            {esp("Revisa el correo: parece incompleto.", "Check the email: it looks incomplete.")}
          </p>
        )}
      </div>

      <div className="relative mt-5">
        <label htmlFor={id("telefono")} className={etiqueta}>
          {esp("Teléfono", "Phone")}
        </label>
        <input
          id={id("telefono")}
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          aria-invalid={errores.telefono || undefined}
          aria-describedby={errores.telefono ? id("telefono-e") : undefined}
          className={claseInput("telefono")}
        />
        {errores.telefono && (
          <p id={id("telefono-e")} className={ayudaError}>
            {esp("Escribe un teléfono con al menos 7 dígitos.", "Enter a phone number with at least 7 digits.")}
          </p>
        )}
      </div>

      <div className="relative mt-5">
        <label htmlFor={id("como")} className={etiqueta}>
          {esp("¿Cómo nos conociste?", "How did you hear about us?")}
        </label>
        <select
          id={id("como")}
          name="comoNosConocio"
          value={como}
          onChange={(e) => setComo(e.target.value)}
          aria-invalid={errores.comoNosConocio || undefined}
          aria-describedby={errores.comoNosConocio ? id("como-e") : undefined}
          className={`${claseInput("comoNosConocio")} ${como ? "" : "text-ink-subtle"}`}
        >
          <option value="">{esp("Elige una opción", "Pick one")}</option>
          <optgroup label={esp("Redes sociales", "Social media")}>
            {redes.map((o) => (
              <option key={o.valor} value={o.valor} className="text-ink">
                {esp(o.es, o.en)}
              </option>
            ))}
          </optgroup>
          <optgroup label={esp("Otros", "Other")}>
            {otros.map((o) => (
              <option key={o.valor} value={o.valor} className="text-ink">
                {esp(o.es, o.en)}
              </option>
            ))}
          </optgroup>
        </select>
        {errores.comoNosConocio && (
          <p id={id("como-e")} className={ayudaError}>
            {esp("Elige cómo nos conociste.", "Tell us how you heard about us.")}
          </p>
        )}
      </div>

      <div className="mt-6 grid gap-4 rounded-xl bg-surface-muted p-4">
        <label className="flex cursor-pointer items-start gap-3 text-xs leading-[1.45] text-ink-muted">
          <input
            type="checkbox"
            name="marketing"
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
            className="mt-0.5 size-6 shrink-0 rounded-xs accent-secondary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
          <span>
            {t(c.marketing)}{" "}
            <span className="font-semibold text-ink-subtle">{esp("(opcional)", "(optional)")}</span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3 text-xs leading-[1.45] text-ink-muted">
          <input
            type="checkbox"
            name="legal"
            checked={legal}
            onChange={(e) => setLegal(e.target.checked)}
            aria-invalid={errores.legal || undefined}
            className="mt-0.5 size-6 shrink-0 rounded-xs accent-secondary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
          <span className={errores.legal ? "text-error-700" : undefined}>
            {t(c.legalAntes)}
            <a
              href={`/legal/${legalConfig.privacidad.slug}`}
              target="_blank"
              rel="noopener"
              className="font-semibold text-ink-brand underline underline-offset-2"
            >
              {t(c.privacidad)}
            </a>
            {t(c.conector)}
            <a
              href={`/legal/${legalConfig.terminos.slug}`}
              target="_blank"
              rel="noopener"
              className="font-semibold text-ink-brand underline underline-offset-2"
            >
              {t(c.terminos)}
            </a>
            {t(c.legalDespues)}{" "}
            <span className="font-semibold text-ink-subtle">{esp("(obligatorio)", "(required)")}</span>
          </span>
        </label>
      </div>

      {fallo && (
        <p role="alert" className="mt-4 text-sm font-medium text-error-500">
          {fallo}
        </p>
      )}

      <button
        type="submit"
        disabled={estado === "enviando" || !legal}
        className="mt-6 min-h-13 w-full rounded-full bg-cta px-6 py-3.5 text-base font-bold text-ink-inverse shadow-cta transition-colors hover:bg-cta-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-45"
      >
        {estado === "enviando" ? esp("Registrando…", "Signing you up…") : esp("Quiero registrarme", "Sign me up")}
      </button>
    </form>
  );
}

export default RegisterForm;
