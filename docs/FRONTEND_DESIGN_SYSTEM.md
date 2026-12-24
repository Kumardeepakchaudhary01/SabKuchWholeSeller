# SabKuch Wholesaler — Frontend Design System

## 1. Design direction

**Visual concept: Trusted Wholesale Commerce.** The interface should feel like a mature, dependable commerce platform: clear product photography, transparent pricing, calm navigation, predictable actions and visible order assurance. Avoid flashy gradients, neon colors, oversized marketing typography, excessive shadows, or a generic AI-generated dashboard look.

The same visual language is shared across Buyer, Seller and Admin. Their layouts differ by task: Buyer is discovery/checkout focused; Seller is operational; Admin is data-dense and permission-focused.

## 2. Brand palette — fixed starting tokens

Use a distinct SabKuch wholesale identity: deep green chrome, yellow and lime accents, and warm off-white surfaces. Semantic status colors remain supporting colors only. The previous navy/blue starting palette is superseded by ADR-M7-002.

| Token | Hex | Use |
|---|---|---|
| `brand-950` | `#176B45` | Primary brand green, sidebar and high-trust anchors. |
| `brand-900` | `#145C3A` | Darker brand hover/pressed companion. |
| `brand-800` | `#0E4A32` | Deepest brand pressed state. |
| `action-600` | `#176B45` | Primary CTA, links and active controls on light surfaces. |
| `action-700` | `#145C3A` | Primary CTA pressed/hover state. |
| `lime` | `#B9E36A` | Secondary accent fill; never for body text on white. |
| `yellow` | `#F8D849` | Active navigation and rare attention accent; never for body text on white. |
| `canvas` | `#F7F8F3` | Main app background. |
| `surface` | `#FFFFFF` | Cards, sheets, panels, forms. |
| `surface-subtle` | `#E7EDE4` | Input backgrounds, table header, grouped sections. |
| `text-primary` | `#17251D` | Main text. |
| `text-secondary` | `#3E5348` | Secondary labels and descriptions. |
| `text-muted` | `#5E6E66` | Metadata; keep contrast for the actual font size. |
| `border` | `#C9D4C6` | Dividers, card borders and form controls. |
| `focus-ring` | `#17251D` | Keyboard/focus indicator on light and green surfaces. |
| `success` | `#15803D` | Completed/verified/accepted state. |
| `warning` | `#B45309` | Pending/review/attention state. |
| `danger` | `#B91C1C` | Failed/blocked/destructive action. |
| `info` | `#0369A1` | Informational system state. |

### Color rules
- Primary CTA: `action-600` with white text. Use a clear action label such as “Continue to checkout”, not vague “Submit”.
- Brand chrome: deep green is used for logo/header/sidebar, not as a full-page dark background.
- Product surfaces: white cards on the warm off-white canvas.
- Yellow and lime are fills or accents with dark text. Do not use them as body text on white.
- Status colors are semantic and consistent; never use green merely as decoration.
- Do not communicate state by color alone. Include text and/or icon.
- Avoid using yellow or lime for long text or small low-contrast labels.
- Do not create different Buyer/Seller colors that make the app feel like two products.

## 3. Typography

- Primary family: Inter. System fallback: `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, sans-serif.
- Hindi/Devanagari fallback: Noto Sans Devanagari or an OS-supported fallback. Verify actual font rendering on Android/iOS.
- Use tabular numerals for prices, quantities, dates and financial tables.
- Mobile: body 14–16sp; small metadata 12–13sp; section heading 18–22sp; screen title 22–26sp.
- Admin: body 14px; data table 13–14px; page heading 22–26px; avoid tiny labels.
- Use sentence case. Avoid all-caps except tiny, non-essential metadata.

## 4. Spacing, shape and elevation

- Base spacing unit: 4px/dp. Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48.
- Mobile screen side padding: 16–20dp; large tablet layout 24dp.
- Card radius: 12px; input/button radius: 10px; modal/sheet radius: 16px.
- Prefer subtle 1px borders over strong drop shadows. Elevation is reserved for overlays, menus and floating controls.
- Minimum interactive target: 44×44pt (iOS) / 48×48dp (Android) wherever practical.
- Use consistent icon sizes: 16px inline, 20px controls, 24px navigation.

## 5. Product experience principles

### Buyer mobile app
- Search and category discovery must be prominent; use realistic wholesale product imagery.
- Product cards should show product name, pack/variant, clear buyer price, unit basis, MOQ, availability and Seller identity where appropriate.
- Avoid false urgency, fake discounts, fake ratings or invented delivery promises.
- Product detail must make unit/pack size and price basis unambiguous (e.g. per case, per kg, per unit).
- Cart and checkout must show item subtotal, markup-inclusive Buyer item price, tax, delivery, fee and discount separately when applicable.
- Before payment, show the final order total and any material quote changes; user must acknowledge changed quote.
- Order timeline should show meaningful states, not raw internal enums.

### Seller mobile app
- Prioritize operational clarity: onboarding steps, document status, products, stock, POs, dispatch and payable summary.
- Seller earnings must show Seller-side list price/payable basis and must not reveal platform markup or other Sellers' data.
- High-impact actions (stock adjustment, accept/reject PO, bank change) require confirmation and explanatory text.

### Admin web portal
- Desktop-first responsive layout, fixed left navigation, clear page title/action area, filter row, KPI strip only where useful, then operational table/queue.
- Keep finance screens data-dense but scannable. Prefer reconciliation bridges/waterfalls and exception tables to misleading pie charts.
- Expose only fields required by the current role. Mask PII and bank data by default.
- Destructive/high-risk actions use a confirmation dialog with impact, reason and step-up/maker-checker where required.

## 6. Shared component inventory

Build reusable primitives before repeating screen-specific markup:
- App shell, top bar, bottom navigation, Admin sidebar and breadcrumbs.
- Buttons: primary, secondary, tertiary, destructive, icon-only.
- Inputs: text, phone, searchable select, quantity stepper, date range, address fields, file upload.
- Product card, price breakdown, MOQ label, stock indicator, Seller identity line.
- Order status timeline, shipment tracking panel, OBD evidence panel.
- Status badge, alert/banner, tooltip, empty state, skeleton, inline error, retry panel.
- Data table with sorting/filtering/pagination/column visibility/export state.
- Confirmation dialog, drawer, bottom sheet, toast, permission-denied state.

Every component must support disabled, loading, error, focus, hover/pressed, accessibility label and long-content behavior where relevant.

## 7. Required UI states on every data-driven screen

- Initial loading/skeleton.
- First-use empty state with one useful next action.
- Populated state.
- Validation error next to the field.
- Server error with safe message and retry where safe.
- Offline/stale-data state with timestamp where relevant.
- Permission denied (do not reveal whether an inaccessible object exists).
- Conflict/expired quote state.
- Partial failure for independent widgets without corrupting the main workflow.

Financial commands must not be auto-replayed by the UI after an uncertain outcome. Show pending/verification state and query the server using the same operation identity.

## 8. Motion and feedback

- Use short, restrained 150–220ms transitions for state changes and drawers.
- Avoid motion that blocks a transaction or obscures status.
- Show immediate local press feedback, but only show success after the backend confirms commit.
- Respect reduced-motion preferences.

## 9. Accessibility and localization

- Target WCAG 2.2 AA contrast for web surfaces and equivalent accessible contrast for mobile.
- Keyboard navigation and visible focus states for all Admin controls.
- Screen-reader labels for icon-only buttons, form fields and status elements.
- Do not rely on color alone; include textual status.
- Test dynamic font scaling, long Hindi strings, Devanagari shaping and smaller devices.
- Currency is formatted in INR; API stores integer paise. Display timezone defaults to Asia/Kolkata.

## 10. Layout patterns

- Buyer home: green brand header; search input; category shortcut; curated sections only when backed by real catalogue; product list/grid; bottom navigation.
- Product details: image gallery, product/pack details, price basis, MOQ, available stock status, Seller details and sticky add-to-cart action.
- Cart: grouped by Seller; quantity controls; availability/MOQ; price summary and quote action.
- Checkout: address/serviceability, delivery/OBD availability, quote expiry, line breakdown, total and payment action.
- Seller dashboard: operational summary cards, pending POs, low-stock list, onboarding/document tasks.
- Admin overview: left sidebar, top context bar, KPI summary, priority exceptions, recent activity; keep page uncluttered.

## 11. Design acceptance checklist

- [ ] Shared tokens are implemented once and used in mobile and web.
- [ ] Buyer/Seller/Admin visual hierarchy is consistent.
- [ ] All interactive controls meet touch/keyboard and accessibility needs.
- [ ] All data-driven screens include loading/empty/error/permission/conflict states.
- [ ] Financial breakdowns match backend contract and do not mislabel GMV/revenue/payable/margin.
- [ ] Seller never sees Buyer price as Seller earnings or platform margin.
- [ ] No fake trust marks, payment badges, ratings, delivery promises or security claims are displayed.
- [ ] Screens are tested at narrow mobile widths and common desktop widths.
