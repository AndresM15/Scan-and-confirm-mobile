// eslint-disable-next-line @typescript-eslint/no-require-imports
const palette = require('./colors') as Record<
  | 'bg'
  | 'surface'
  | 'cyan'
  | 'neon'
  | 'danger'
  | 'white'
  | 'muted'
  | 'placeholder'
  | 'meta'
  | 'field'
  | 'notice',
  string
>;

export const colors = palette;

// Iconos de trazo fino, como pide el diseño
export const ICON_STROKE = 1.5;
