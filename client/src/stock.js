// Small stock calculations used by the page and the 3D warehouse.
export const PACKS_PER_BOX = 10;

export const isLow = (medicine) => medicine.stock <= medicine.reorderLevel;

// How many 3D boxes to show. A part-full box still counts as one box.
export const boxesFor = (stock) => Math.ceil(stock / PACKS_PER_BOX);
