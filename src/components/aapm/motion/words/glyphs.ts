/** Outlines on a 24 px grid that morph well into each other. Stroke glyphs for controls, solid shapes for pictures. */
export const GLYPHS = {
  play: 'M8 5.5V18.5L18.5 12Z',
  pause: 'M8.5 5.5V18.5M15.5 5.5V18.5',
  stop: 'M6.5 6.5H17.5V17.5H6.5Z',
  menu: 'M4 7H20M4 12H20M4 17H20',
  close: 'M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5',
  plus: 'M12 5V19M5 12H19',
  minus: 'M5 12H19',
  check: 'M5 12.5L10 17.5L19 7',
  arrow: 'M5 12H19M13 6L19 12L13 18',
  down: 'M6 9L12 15L18 9',
  up: 'M6 15L12 9L18 15',
  copy: 'M9 9H19V19H9ZM15 9V5H5V15H9',
  download: 'M12 4V15M7 10.5L12 15.5L17 10.5M5 20H19',
  sun: 'M12 8A4 4 0 1 1 12 16A4 4 0 1 1 12 8ZM12 2.5V4.5M12 19.5V21.5M2.5 12H4.5M19.5 12H21.5',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4A6.8 6.8 0 0 0 20 14.5Z',
} as const
export type GlyphName = keyof typeof GLYPHS

export const SHAPES = {
  egg: 'M12 2.5C8 2.5 4.8 8.6 4.8 13.6A7.2 7.2 0 0 0 19.2 13.6C19.2 8.6 16 2.5 12 2.5Z',
  drop: 'M12 2.5C12 2.5 5.2 10 5.2 14.6A6.8 6.8 0 0 0 18.8 14.6C18.8 10 12 2.5 12 2.5Z',
  leaf: 'M20.5 3.5C9 3.5 4 8.5 4 14.5A6 6 0 0 0 10 20.5C16.5 20.5 20.5 14.5 20.5 3.5Z',
  barn: 'M3.5 21V10.5L12 3.5L20.5 10.5V21Z',
  shield: 'M12 2.5L20 5.5V11.5C20 16.5 16.5 20 12 21.5C7.5 20 4 16.5 4 11.5V5.5Z',
  sun: 'M12 4.5A7.5 7.5 0 1 1 12 19.5A7.5 7.5 0 1 1 12 4.5Z',
} as const
export type ShapeName = keyof typeof SHAPES
