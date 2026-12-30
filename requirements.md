# MORPH3D Product Requirements

## Product and design

Build on the supplied MORPH3D visual reference as a responsive storefront for custom 3D printing. Retain its deep-navy, cyan-accent, white-workbench, and amber-CTA visual language, with layouts that work on desktop, tablet, and mobile.

## User-facing experience

- Support English (`en`), Japanese (`ja`), and Traditional Chinese (`zh-TW`) across storefront copy, navigation, option labels, upload feedback, mesh-validation warnings, Three.js controls, accessible labels, cart, and demo checkout.
- Default to Traditional Chinese to preserve the reference design. Persist the selected locale in browser storage under `morph3d-locale-v1`; update the document language and title when it changes.
- Display quotes, cart items, shipping, illustrative tax, and totals exclusively in USD across all locales, using locale-aware USD formatting. These are illustrative front-end estimates, not conversions, supplier quotes, or live prices.
- Persist only newly versioned USD cart data under `morph3d-cart-usd-v1`; do not reinterpret legacy TWD cart amounts as USD.
- Keep all website visual assets local under `client/public/images/` and reference them as `/images/<filename>`. Reuse only crops from the supplied MORPH3D design image; do not substitute unrelated stock content.

## 3D quote experience

- Preserve the existing Three.js model viewer, its interaction controls, sample model, upload support for STL/OBJ/GLB/3MF/FBX, preliminary mesh checks, configurable printing technology/material/finishing/size, and reactive estimate.
- Describe browser-side mesh checks as preliminary triage, not manufacturing certification. Preserve the GLB meter-to-millimeter conversion and current assumptions for other formats.
- Keep cart and checkout as local front-end demonstrations. Do not claim to create production orders, accept payments, connect Shopify, book delivery, store customer details on a server, or send newsletter emails.

## Delivery checks

- Keep the route manifest valid and synchronized.
- Run `pnpm check` and `pnpm build:static`.
- Verify that every website image path resolves to a local asset, locale text is present for all three supported locales, locale persistence works, and prices remain USD regardless of locale.
