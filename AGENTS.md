<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All UI strings live in `src/i18n/pt-BR.ts`; components import `t` from there — keeps the app ready for translation.
- Database access goes through `src/services/*` (query options + mutations); route components never call Supabase directly — keeps logic portable to a future native app.
- Every user-owned table has `user_id NOT NULL`, RLS policies scoped to `auth.uid()`, and the `force_owner`/`lock_owner` triggers — ownership is enforced in the database, never trusted from the client.
- Recurring items are templates (`task_templates`) plus per-day occurrences (`tasks`, unique on template+date) — editing a template never rewrites past history.
- Username sign-in is resolved only in `src/lib/auth.functions.ts` (server) with generic errors and per-username rate limiting — e-mails are never exposed to the browser.
- The owner's predefined routine is applied only by `apply_owner_template` via DB triggers when an `owner_allowlist` e-mail is confirmed — never by signup order or client code.
- Money is stored as integer cents — avoids floating-point errors.
- Design tokens (colors, gradients, shadows, motion) live only in `src/styles.css`; components use semantic classes/variants.
