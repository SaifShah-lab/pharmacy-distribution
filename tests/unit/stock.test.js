import { expect, it } from 'vitest';
import { boxesFor, isLow } from '../../client/src/stock.js';

it.each([[0, 0], [1, 1], [10, 1], [11, 2], [240, 24]])('%i packs are shown as %i boxes', (packs, boxes) => {
  expect(boxesFor(packs)).toBe(boxes);
});
it('is low at or below the reorder level', () => {
  expect(isLow({ stock: 51, reorderLevel: 50 })).toBe(false);
  expect(isLow({ stock: 50, reorderLevel: 50 })).toBe(true);
});
