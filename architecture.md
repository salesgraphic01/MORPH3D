# MORPH3D Architecture

## Existing architecture

MORPH3D is a single-page React 19 and TypeScript storefront served and statically built by Vite. `client/src/pages/Home.tsx` owns the quote workbench, upload/cart/checkout UI and page content. `client/src/components/ModelViewer.tsx` renders the interactive scene with Three.js and OrbitControls. `client/src/lib/model.ts` parses supported 3D formats and performs browser-side preliminary mesh inspection. Styling is maintained in `client/src/index.css`; Vite serves static assets from `client/public/` and writes the static build to `dist/public`.

## Design direction

Continue the user's approved reference design: a polished digital-fabrication storefront with deep navy, luminous cyan details, clean white workbench surfaces and restrained amber calls to action. Preserve the existing responsive layout and interaction patterns.

## Localization and pricing design

Add one shared localization module at `client/src/lib/i18n.ts` containing the supported `en`, `ja`, and `zh-TW` message maps, a safe locale type, locale-aware USD formatter, locale storage key and locale validation. Keep the default locale `zh-TW`; initialize from `morph3d-locale-v1`, update document `lang` and title, and persist locale changes. Pass the active locale into the model viewer and model-inspection messages instead of duplicating translation logic.

Prices remain a single illustrative USD-denominated model regardless of locale. The UI formats with `Intl.NumberFormat` using the active locale and currency `USD`; no exchange-rate service or TWD display is present. Version browser cart storage at `morph3d-cart-usd-v1` so legacy TWD values are ignored rather than mislabeled.

## Local visual assets

Crop the 11 existing requested visual regions from the user-provided design image into named JPEG files in `client/public/images/`. All storefront image tags use same-origin `/images/<filename>` URLs. Keep the application-logo metadata pointed to a committed local project asset.

## Data and trust boundaries

No backend changes are required. Uploads, quote calculations, cart persistence and the demo checkout remain browser-local. No production order, payment, newsletter subscription, or delivery booking is added. Mesh validation remains a heuristic preflight and must be described as such.

## Verification

Add focused unit tests for locale-message coverage and USD formatting. Run the existing TypeScript check and static build. Verify asset references against files on disk and exercise locale switching/persistence and USD display in the browser if Preview can be started through the existing Webdev runtime flow.
