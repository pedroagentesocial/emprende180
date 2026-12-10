/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Server-only. Resend key, used to send email. */
  readonly RESEND_API_KEY: string;
  /** Server-only. Recipient of the new-lead notification. */
  readonly NOTIFY_EMAIL_TO: string;
  /** Server-only. Sender address, verified in Resend. */
  readonly NOTIFY_EMAIL_FROM: string;
  /**
   * Server-only. GoHighLevel "Inbound Webhook". Every captured lead is sent
   * there as well as by notification email. Empty → nobody is called.
   * ⚠️ If it is switched on, the privacy notice has to name GoHighLevel as a
   * data processor: it receives identifiable data.
   */
  readonly GHL_WEBHOOK_URL: string;
  /** Public. GA4 measurement ID. Empty → no analytics. */
  readonly PUBLIC_GA4_ID: string;
  /**
   * Public. The GHL booking calendar link for /agenda ("Copy link" in GHL
   * Calendars, e.g. https://api.leadconnectorhq.com/widget/booking/<id>).
   * Without it /agenda shows the email and the address instead, and the footer
   * does not link to it. Changing it needs a redeploy.
   */
  readonly PUBLIC_GHL_AGENDA_URL?: string;
  /**
   * Server-only. Postgres for the student area. Any provider will do.
   * Without it: in development the area runs in memory; in production it fails
   * at startup, on purpose.
   */
  readonly DATABASE_URL: string;
  /**
   * Server-only. Comma-separated emails that get in as admin.
   * Solves the first-administrator chicken and egg: they cannot register from a
   * panel that nobody can get into yet.
   */
  readonly ADMIN_EMAILS: string;
  /**
   * Development only. Fixed password for the seeded admins when there is no
   * database. See the note in `src/lib/data.ts`: it cannot run in production,
   * because production without `DATABASE_URL` refuses to start.
   */
  readonly DEMO_CLAVE: string;
  /**
   * Cloudflare Turnstile. BOTH or neither: with only one of them the captcha
   * stays off on purpose. See `src/lib/captcha.ts`.
   */
  /**
   * Server-only. The "Inbound Webhook" of the GHL workflow that handles
   * students: it receives every sign-up, deactivation and reactivation from the
   * portal. Empty → nothing is sent. See `src/lib/ghl.ts`.
   *
   * It is NOT the same one as `GHL_WEBHOOK_URL`: that one takes the landing's
   * leads, which are strangers who left an email. These are people who paid.
   * Two audiences, two workflows.
   */
  readonly GHL_ALUMNOS_WEBHOOK_URL: string;
  /**
   * Server-only. Optional "Inbound Webhook" for the /register sign-ups. Empty:
   * they go through `GHL_WEBHOOK_URL`, tagged `registro`.
   */
  /**
   * Server-only. GHL by API instead of Inbound Webhooks (those are a premium,
   * per-execution trigger). A Private Integration token of the sub-account with
   * contacts permissions, and the sub-account (location) id. With both set,
   * sign-ups, landing leads and portal events go through `src/lib/ghlApi.ts`.
   */
  readonly GHL_API_TOKEN?: string;
  readonly GHL_LOCATION_ID?: string;
  /** Tests only: points the GHL API at a mock. */
  readonly GHL_API_BASE?: string;
  readonly GHL_REGISTRO_WEBHOOK_URL: string;
  readonly TURNSTILE_SITE_KEY: string;
  readonly TURNSTILE_SECRET_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}


declare global {
  /**
   * What the middleware leaves resolved for the protected pages.
   *
   * ⚠️ It goes INSIDE `declare global`. This file has an `export {}` at the end,
   * so it is a module: a loose `declare namespace App` would stay inside the
   * module and `Astro.locals.student` wouldn't exist for the rest of the
   * project. Four type errors, no more and no less.
   */
  namespace App {
    interface Locals {
      /** Set by `src/middleware.ts` on the `/student` and `/admin` routes. */
      student?: import("@lib/data").Student;
    }
  }

  interface Window {
    /** Injected by GA4. It may not exist: check before calling it. */
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    /**
     * Injected by Cloudflare Turnstile, and only on `/login` and only when the
     * captcha is switched on. Always check before calling: on every other page,
     * and with the captcha off, this is `undefined`.
     */
    turnstile?: {
      render(
        element: HTMLElement,
        options: {
          sitekey: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ): string;
      reset(widgetId?: string): void;
    };
  }
}

export {};
