/** Environment variables set in Cloudflare Pages → Settings → Variables and Secrets. */
export type Env = {
  RESEND_API_KEY: string;
  RESEND_SEGMENT_ID: string;
  FROM_EMAIL: string;
  SITE_URL: string;
  /** Any long random string; signs confirmation links. */
  CONFIRM_SECRET: string;
  /** Optional: where reader replies go (e.g. the brand Gmail). */
  REPLY_TO?: string;
};

export type PagesContext = { request: Request; env: Env };

export const REQUIRED_SETTINGS = ["RESEND_API_KEY", "RESEND_SEGMENT_ID", "FROM_EMAIL", "SITE_URL", "CONFIRM_SECRET"] as const;

/** Names (never values) of required settings that are missing or empty. */
export function missingSettings(env: Partial<Record<string, unknown>>): string[] {
  return REQUIRED_SETTINGS.filter((name) => typeof env[name] !== "string" || (env[name] as string).trim() === "");
}

const FREE_MAIL = /@(gmail|googlemail|yahoo|outlook|hotmail|live|icloud|me|aol|proton|protonmail)\.[a-z.]+>?\s*$/i;

/** Settings that are present but can't work (e.g. sending "from" a Gmail address, which Resend refuses). */
export function settingProblems(env: Partial<Record<string, unknown>>): string[] {
  const problems: string[] = [];
  const from = typeof env.FROM_EMAIL === "string" ? env.FROM_EMAIL.trim() : "";
  if (from && FREE_MAIL.test(from)) {
    problems.push("FROM_EMAIL must be on a domain verified in Resend, or onboarding@resend.dev while testing (not Gmail, Outlook, etc.)");
  }
  const site = typeof env.SITE_URL === "string" ? env.SITE_URL.trim() : "";
  if (site && !/^https:\/\/[^/\s]+\/?$/.test(site)) problems.push("SITE_URL should look like https://your-site.workers.dev (no path)");
  return problems;
}
