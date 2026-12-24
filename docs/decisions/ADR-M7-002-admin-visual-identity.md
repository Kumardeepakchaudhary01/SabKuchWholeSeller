# ADR-M7-002 — SabKuch Admin visual identity

**Status:** Accepted  
**Date:** 24 December 2026

## Context

M7 delivered a functional Admin shell using the original navy and commerce-blue starting palette in `docs/FRONTEND_DESIGN_SYSTEM.md` and `contracts/design-tokens.json`. The Admin review found that shell visually generic.

The requested direction uses Blinkit’s energy as inspiration only. SabKuch must keep a distinct B2B identity and must not copy Blinkit UI, logo, assets or layouts.

Proposed colors were checked for WCAG 2.2 AA contrast before adoption:

| Pair | Ratio | Result |
|---|---|---|
| `#17251D` on `#FFFFFF` | 15.92:1 | Pass |
| `#17251D` on `#F7F8F3` | 14.92:1 | Pass |
| `#FFFFFF` on `#176B45` | 6.51:1 | Pass |
| `#17251D` on `#F8D849` | 11.31:1 | Pass |
| `#17251D` on `#B9E36A` | 10.81:1 | Pass |
| `#F8D849` on `#FFFFFF` | 1.41:1 | Fail — yellow is not used as text on white |
| `#B9E36A` on `#FFFFFF` | 1.47:1 | Fail — lime is not used as text on white |
| `#B9E36A` on `#176B45` | 4.42:1 | Fail for normal text — lime is not used as small text on green |

The existing token slots still require brand 900/800 companions. Those darker greens were derived only to fill the existing contract keys and were contrast-checked with white text.

## Decision

1. Replace the navy/blue starting palette with the SabKuch green, yellow and lime identity in the single canonical contract `contracts/design-tokens.json`.
2. Keep one shared token package. Mobile and Admin continue to consume `@sabkuch/design-tokens`.
3. Rename accent keys from `teal700`/`amber500` to `lime`/`yellow` so the contract matches the new identity.
4. Use `#17251D` as the focus ring so the indicator remains visible on white, canvas, yellow and green surfaces.
5. Update `docs/FRONTEND_DESIGN_SYSTEM.md` so the design-system palette no longer conflicts with the contract.
6. Redesign the Admin shell only. Do not add operational modules, fake metrics or a second token system.

## Consequences

- Buyer, Seller and Admin share the new palette through the same tokens.
- Yellow and lime are restricted to fills, active states and accents with dark text.
- Native mobile visual verification remains outstanding until a device or emulator run is available.
