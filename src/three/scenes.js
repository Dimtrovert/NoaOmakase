import { createEveningChapter } from './evening/chapter.js';
import { createHouseChapter } from './house/chapter.js';
import { createNigiriChapter } from './nigiri/chapter.js';
import { createPiecesChapter } from './pieces/chapter.js';
import { createSourceChapter } from './source/chapter.js';

/** Memasangkan tiap bab halaman dengan adegan 3D-nya. Mengembalikan bab pembuka. */
export function attachScenes(stage, parts, { lamps, pieces, placeLabels, cardEdge }) {
  const first = stage.attach(parts.nigiri, (context) => createNigiriChapter({ ...context, lamps }));
  stage.attach(parts.pieces, (context) => createPiecesChapter({ ...context, state: pieces }));
  stage.attach(parts.source, (context) => createSourceChapter({ ...context, placeLabels }));
  stage.attach(parts.house, createHouseChapter);
  stage.attach(parts.evening, (context) => createEveningChapter({ ...context, cardEdge }));
  return first;
}
