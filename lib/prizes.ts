/** Prize money for first place, in rupees, exactly as in Maya's change document (20 December 2026). */
export type PrizeRow = { km: number; men: { standard: number; premium: number }; women: { standard: number; premium: number } };

const row = (km: number, menStandard: number, menPremium: number, womenStandard: number, womenPremium: number): PrizeRow => ({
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
  row(33, 40000, 45000, 45000, 50000),
  row(42, 45000, 50000, 50000, 55000),
  row(50, 50000, 100000, 55000, 120000),
];

export const otherPlaces = "A special edition medal and a gift hamper";
