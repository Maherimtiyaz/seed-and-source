/**
 * Cloudflare Workers entry point. The site was deployed as a Worker with static
 * assets, and Workers don't run the Pages-only functions/ folder, so this file
 * routes the two signup endpoints to the same handlers and serves everything
 * else from dist/. (functions/ still works if the site is ever moved to Pages.)
 */

import { onRequestGet as confirm } from "../functions/api/confirm.ts";
import { onRequestPost as subscribe } from "../functions/api/subscribe.ts";
import { missingSettings, settingProblems, type Env } from "../functions/_lib/env.ts";

export type WorkerEnv = Env & { ASSETS: { fetch(request: Request): Promise<Response> } };

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/subscribe") {
      return request.method === "POST" ? subscribe({ request, env }) : new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
    }
    if (pathname === "/api/confirm") {
      return request.method === "GET" ? confirm({ request, env }) : new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
    }
    if (pathname === "/api/health") {
      // Which settings are configured (names only, never values), to debug a deploy.
      const missing = missingSettings(env);
      const problems = settingProblems(env);
      // ?deep=1 also asks Resend whether the key can manage contacts in the segment.
      // Read-only; only the status and Resend's error message are returned, never contact data.
      if (new URL(request.url).searchParams.get("deep") === "1" && missing.length === 0) {
        const response = await fetch(`https://api.resend.com/contacts?segment_id=${encodeURIComponent(env.RESEND_SEGMENT_ID)}&limit=1`, {
          headers: { Authorization: `Bearer ${env.RESEND_API_KEY}` },
        });
        if (!response.ok) {
          let message = "";
          try {
            message = ((await response.json()) as { message?: string }).message ?? "";
          } catch {
            // no JSON body
          }
          problems.push(`Resend contacts check failed (${response.status}): ${message.slice(0, 200)}`);
        }
      }
      return Response.json({ ok: missing.length === 0 && problems.length === 0, missing, problems, replyTo: Boolean(env.REPLY_TO) }, { headers: { "Cache-Control": "no-store" } });
    }
    if (pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
