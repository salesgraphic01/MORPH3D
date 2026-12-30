# MORPH3D Agent Handoff Guide

> Project-specific handoff notes for future coding agents. This is a concise guide derived from the MORPH3D codebase, not a verbatim copy of any platform-internal system prompt or skill file.

## Project at a glance

MORPH3D is a responsive storefront prototype for custom 3D printing. Its reference is the user-supplied MORPH3D visual design. The client uses React, TypeScript, Vite, Three.js, and Lucide icons. The current implementation is frontend-first: the estimator, cart, and checkout demo do not create production orders or collect payment.

## Key files

- `client/src/pages/Home.tsx` — single-page storefront, language selector, upload flow, quote configuration, cart, and demo checkout.
- `client/src/components/ModelViewer.tsx` — Three.js preview canvas and viewer controls.
- `client/src/lib/model.ts` — model-format parsing and preliminary mesh checks.
- `client/src/lib/i18n.ts` — English, Japanese, and Traditional Chinese text, locale detection, and USD formatting.
- `client/src/index.css` — page styling and responsive breakpoints.
- `client/public/images/` — locally served visual assets; reference them with `/images/<filename>`.
- `client/public/manus-routes.json` — declared website routes.
- `TODO.md` — feature acceptance clauses and progress tracking.

## Project-specific constraints

1. Preserve the visual direction of the supplied reference: deep navy, cyan accents, bright workbench cards, and orange primary call-to-action.
2. Keep all storefront image references local to `client/public/images/`. Do not reintroduce `/manus-storage/` references for these images.
3. Support `en`, `ja`, and `zh-TW`. When adding visible copy, add translations to the shared message maps in `client/src/lib/i18n.ts`; also check accessible labels, validation messages, the viewer, and document title.
4. USD is the primary and only displayed currency. Keep estimator constants in USD, format with the locale-aware USD formatter, and do not imply live foreign-exchange conversion.
5. The cart uses browser `localStorage` with the versioned key `morph3d-cart-usd-v1`; it is not a server-side cart or order database.
6. Checkout is demonstrative only. No real payment, Shopify connection, production order creation, shipment booking, or email subscription is implemented. Keep those limitations explicit in copy.
7. Mesh Validation is a browser-side preliminary check, not a manufacturing certification. GLB/glTF units are converted from meters; other accepted formats are assumed to use millimeters.
8. Preserve user changes. Prefer focused edits over replacing large components wholesale.

## Common commands

Run from the project root:

```bash
pnpm dev:static
pnpm check
pnpm build:static
```

The static build is written to `dist/public`. The local Vite server uses the configured port (normally 3000). Keep `client/public/manus-routes.json` synchronized if routes change.

## Change-review reminders

- Verify all referenced `/images/...` files exist in `client/public/images/`.
- Check new visible text in English, Japanese, and Traditional Chinese.
- Keep prices and cart totals in USD regardless of selected language.
- Check the page at desktop, tablet, and mobile widths when changing layout or navigation.
- Clearly label heuristics, estimates, sample testimonials, and disconnected services as demos or requiring confirmation.
