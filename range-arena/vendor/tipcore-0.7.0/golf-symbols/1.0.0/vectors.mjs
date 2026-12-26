// Original small geometric renderings of the canonical symbols, not a font or
// the TIPDots card artwork. A 24x24 viewBox and currentColor work without fonts.
const wave='M3 6 Q6 2 9 6 T15 6 T21 6 M3 12 Q6 8 9 12 T15 12 T21 12 M3 18 Q6 14 9 18 T15 18 T21 18';
const shape=(stroke='',fill='')=>Object.freeze({stroke,fill});
export const GOLF_SYMBOL_VECTORS=Object.freeze({
  fairway:shape(wave),
  green:shape('M5 21 V3 H19 L15 8 L19 13 H5','M5 3 H19 L15 8 L19 13 H5 Z'),
  putt:shape('','M12 3 A9 9 0 1 1 12 21 A9 9 0 1 1 12 3 Z'),
  short:shape('M5 19 L19 5 M10 5 H19 V14'),
  recovery:shape('M3 6 H9 A5 5 0 0 1 14 11 V15 H21 M17 11 L21 15 L17 19'),
  rough:shape(wave),
  bunker:shape('M12 3 A9 9 0 1 1 12 21 A9 9 0 1 1 12 3 Z','M3 12 H21 A9 9 0 0 1 3 12 Z'),
  trees:shape('','M12 2 C11 5 4 8 3 13 C1.5 18 7.5 20 11 15 C11 19 9 20 7 21 H17 C15 20 13 19 13 15 C16.5 20 22.5 18 21 13 C20 8 13 5 12 2 Z'),
  water:shape('M3 8 Q6 4 9 8 T15 8 T21 8 M3 16 Q6 12 9 16 T15 16 T21 16'),
  tee:shape('M4 5 H20 M12 5 V21')
});
