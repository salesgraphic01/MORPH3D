# MORPH3D Website Implementation Skill

> A project-level implementation playbook for future contributors. It summarizes MORPH3D-specific engineering decisions and is not an export of private platform instructions.

## Purpose

Maintain a responsive 3D-printing storefront based on the user's supplied MORPH3D artwork. The site combines a Three.js model preview with a local upload flow, preliminary mesh checks, an illustrative USD estimator, and a browser-persisted demo cart.

## Implementation practices

### Visual assets

The site uses local crops from the supplied design. Keep the image files under `client/public/images/` and reference them with root-relative `/images/...` URLs. Current assets include the dragon hero, bust preview, six application tiles, logo mark, sample testimonial portrait, and gift-box crop. Do not substitute unrelated stock artwork.

### Localization

The supported locales are English (`en`), Japanese (`ja`), and Traditional Chinese (`zh-TW`). `client/src/lib/i18n.ts` owns translations and locale-aware formatting. The selected locale is stored as `morph3d-locale-v1`; visible text, validation states, viewer labels, accessible names, and the document language/title should follow the selected locale. Preserve established product names and file extensions where translating them would reduce clarity.

### Three.js viewer and model checks

The viewer supports orbit/zoom/pan-style inspection and view controls. The model utility accepts STL, OBJ, GLB, 3MF, and FBX inputs. Mesh checks report preliminary geometry information, including dimensions, triangle count, degenerate triangles, open edges, and non-manifold edges when available. Treat results as triage only; do not claim they guarantee printability. GLB/glTF dimensions are converted from meters; other file formats use a millimeter assumption.

### Quotes and money

USD is the primary currency across all locales. Keep quote, cart, shipping, tax, and total display in USD; use the shared formatter from `client/src/lib/i18n.ts`. Prices are front-end estimates based on the model bounding box and selected print options, not a live manufacturing quote or a currency conversion service.

### Cart and checkout

Cart contents use local browser storage under `morph3d-cart-usd-v1`. Validate saved values before rendering. The current checkout is a non-transactional demo: it does not submit customer details to a backend, create an order, charge a card, connect Shopify, or book delivery. Do not remove the demo disclaimer or imply otherwise.

## Development and review

From the project root:

```bash
pnpm dev:static
pnpm check
pnpm build:static
```

For a change to be ready for handoff, confirm the TypeScript check and static build pass, ensure the route manifest is valid, confirm every local image path resolves, and review the changed language/layout state at appropriate viewport widths. For localization changes, check that language switching updates the visible copy, USD remains USD, and a page reload preserves the locale.

## Known boundaries

- The app currently operates as a single-page front-end prototype.
- Mesh validation is preliminary and should not replace a slicer or manufacturing review.
- Quote, shipping, and tax values are illustrative; they are not a confirmed vendor price.
- Authentication, payment processing, live order fulfillment, shipment tracking, and email marketing are not connected.
- Testimonials and other sample customer-facing content remain illustrative.
