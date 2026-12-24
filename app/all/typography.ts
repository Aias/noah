export const CHOICES = {
  quotations: ['In the paragraph', 'Own lines', 'Own lines, centered'],
  quotationType: ['Italic', 'Upright'],
  size: ['Same', 'Smaller'],
  authors: ['After the text', 'Right edge'],
  senses: ['Run on', 'New line'],
  compounds: ['Run on', 'New line', 'One paragraph'],
  later: ['Gray box', 'Lighter', 'Dotted line', 'Line in the margin', 'Unmarked'],
  key: ['Off', 'On'],
} as const;

export type Typography = {
  -readonly [Name in keyof typeof CHOICES]: (typeof CHOICES)[Name][number];
};

export const CURRENT: Typography = {
  quotations: 'In the paragraph',
  quotationType: 'Italic',
  size: 'Same',
  authors: 'After the text',
  senses: 'Run on',
  compounds: 'Run on',
  later: 'Gray box',
  key: 'Off',
};

export const DEFAULTS: Typography = {
  quotations: 'Own lines, centered',
  quotationType: 'Upright',
  size: 'Smaller',
  authors: 'Right edge',
  senses: 'New line',
  compounds: 'One paragraph',
  later: 'Line in the margin',
  key: 'On',
};

export const typography: Typography = { ...DEFAULTS };
