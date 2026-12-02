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

## Application architecture
- Keep public search normalization and bilingual matching in a shared pure module; apply existing catalog filters before ranking and pagination through the unprivileged server client, so suggestions and submitted searches agree without changing product data.
- Keep repeatable administration editors in AdminCollection; use dedicated pages for orders, settings and import because their workflows differ.
- Validate spreadsheet rows in the client-safe import-products module before any authenticated writes, so preview and import use the same rules.
- Keep initial catalog reads in awaited route loaders and server functions; browser storage is only a persisted cart, not the catalog.
- Transfer the per-request QueryClient state through router dehydration and hydration so public catalog SSR and the first client render use identical data.
- Keep the existing inline /admin login; centralize identity transitions in the root and authorize all data operations with database roles and RLS to preserve the current URLs without leaking private data.
- Defer root auth transition work outside the auth subscriber lock and refresh admin access after initial hydration, so confirmation and restored sessions cannot deadlock or leave stale login state.
- Remount the administrative outlet after signed-out cache teardown so active query observers cannot retain an authorized shell after their cache entries are removed.
- Return signup confirmations to the public /auth/confirm page, verify and persist the session before navigating to /admin, and keep role authorization separate from confirmation.
- Store optional user identity fields in owner-only profiles created by an auth lifecycle trigger; keep all administrative privileges exclusively in user_roles.
- Administrator privileges are assigned only through administrator-checked database functions and protected email authorizations; an auth lifecycle trigger activates a preauthorized email only after confirmation, never from signup metadata or first-user claiming.
- Keep product-image storage admin-only; authorize the exact original reference on an active product before serving an allowlisted derivative or a conditional 304. Product browser caches must revalidate every reuse (private, no-cache, must-revalidate) so unpublishing denies subsequent reads; authenticated admin previews remain temporary and unchanged.
- Keep photo optimization in StoreImage and immutable variant manifests, never product records or admin editors, so srcset, WebP and loading priorities cannot change catalog ordering or persisted originals.
- Bind has_role lookups to the caller; expose only active categories and the official settings record publicly to preserve catalog access without broad private-record reads.
- Commit and release stock transactionally on order confirmation and cancellation with row locks, so opening WhatsApp never consumes stock.

- Category cover photos are presentation-only, chosen by slug keywords in Christmas.tsx, so categories need no new database fields.
- Switch the brand logo by changing the single logo pointer import (seasonal: logo-fuego-navidad; regular: logo-fuego) so header, footer, menu, home, about and admin stay consistent.
- Product-card favorites are a browser-only convenience (localStorage), not account data; products with several colors open their page to choose, single-color ones pick a size on the card.
- Storefront styling follows the Urban Luxury direction: effects live as small @utility classes in styles.css (btn-premium, product-card, pill), with no glow, shimmer or particle utilities.
