/**
 * Values documented in FRONTEND_DESIGN_SYSTEM.md that are absent from
 * contracts/design-tokens.json. These are recorded as gaps. They are not
 * added as a second token system.
 */
export const MISSING_CONTRACT_TOKENS = [
  {
    id: 'elevation',
    source: 'docs/FRONTEND_DESIGN_SYSTEM.md §4',
    note: 'The design system reserves elevation for overlays, menus and floating controls, but the JSON contract defines no elevation values.',
  },
  {
    id: 'iconSizes',
    source: 'docs/FRONTEND_DESIGN_SYSTEM.md §4',
    note: 'The design system specifies 16px inline, 20px controls and 24px navigation icons. The JSON contract defines no icon-size tokens.',
  },
  {
    id: 'layoutBreakpoints',
    source: 'docs/FRONTEND_DESIGN_SYSTEM.md §10',
    note: 'The design system describes mobile and desktop layout patterns. Neither the JSON contract nor the design system defines numeric breakpoint tokens.',
  },
  {
    id: 'typographyScale',
    source: 'docs/FRONTEND_DESIGN_SYSTEM.md §3',
    note: 'The JSON contract defines mobile and web body sizes only. Metadata, section-heading and screen-title sizes are ranges in the design system and are not contract tokens.',
  },
  {
    id: 'minTouchTarget',
    source: 'docs/FRONTEND_DESIGN_SYSTEM.md §4',
    note: 'The design system specifies 44×44pt iOS and 48×48dp Android targets. The JSON contract defines no touch-target tokens.',
  },
] as const;

export type MissingContractTokenId = (typeof MISSING_CONTRACT_TOKENS)[number]['id'];
