/**
 * Prize money for first place, in rupees, from Maya's change document (20 December 2026).
 * Maya, 21 December 2026: 33, 42 and 50 km are Premium only, so they have no Standard prize (null).
 */
export type PrizeRow = { km: number; title?: string; men: { standard: number | null; premium: number }; women: { standard: number | null; premium: number } };

const row = (km: number, menStandard: number | null, menPremium: number, womenStandard: number | null, womenPremium: number): PrizeRow => ({
  km,
  men: { standard: menStandard, premium: menPremium },
  women: { standard: womenStandard, premium: womenPremium },
});

export const prizes: PrizeRow[] = [
  row(5, 10000, 15000, 15000, 20000),
  row(8, 15000, 20000, 20000, 25000),
  row(10, 20000, 25000, 25000, 30000),
  row(12, 25000, 30000, 30000, 35000),
  row(15, 30000, 35000, 35000, 40000),
  row(21, 35000, 40000, 40000, 45000),
  row(33, null, 45000, null, 50000),
  row(42, null, 50000, null, 55000),
  { ...row(50, null, 100000, null, 120000), title: "Ultra Marathon" },
];

/** Maya, 24 December 2026: the same prize money in every distance, Standard and Premium. */
export const otherPlaces = [
  { place: "Second place", amount: 8000 },
  { place: "Third place", amount: 5000 },
];
export const otherPlacesGift = "A special edition medal and a gift hamper";
