"use strict";

const groups = {
  dimensions: [
    ["length", "Uzunluk", 40, "cm", true], ["width", "Genişlik", 35, "cm", true],
    ["height", "Yükseklik", 39, "cm", true], ["thickness", "Cam kalınlığı", 6, "mm", true],
    ["count", "Akvaryum adedi", 1, "", true]
  ],
  prices: [
    ["glassPrice", "Cam m² fiyatı", 1500, "TL"], ["waste", "Fire payı", 5, "%"],
    ["siliconePrice", "Silikon fiyatı", 0, "TL/adet"], ["siliconeCount", "Silikon / akvaryum", 0, "adet"],
    ["extra", "Akvaryum başı ek bedel", 0, "TL"]
  ],
  sheets: [["sheetLength", "Levha uzunluğu", 321, "cm", true], ["sheetWidth", "Levha genişliği", 225, "cm", true]]
};

function calculate({ length, width, height, thickness, count, glassPrice, waste,
  siliconePrice, siliconeCount, extra, sheetLength, sheetWidth }) {
  const deduction = 2 * thickness / 10;
  const innerLength = length - deduction;
  const innerWidth = width - deduction;
  if (innerLength <= 0 || innerWidth <= 0) return null;
  const parts = [
    ["Taban", innerLength, innerWidth], ["Ön", length, height], ["Arka", length, height],
    ["Sağ yan", innerWidth, height], ["Sol yan", innerWidth, height]
  ];
  const area = parts.reduce((total, [, a, b]) => total + a * b, 0) * count / 10000;
  const wasteArea = area * (1 + waste / 100);
  const glass = wasteArea * glassPrice;
  const silicone = siliconePrice * siliconeCount * count;
  const production = glass + silicone;
  const quote = production + extra * count;
  const sheets = Math.ceil(wasteArea / (sheetLength * sheetWidth / 10000));
  const oversized = parts.some(([, a, b]) =>
    !(a <= sheetLength && b <= sheetWidth) && !(a <= sheetWidth && b <= sheetLength));
  return { parts, area, wasteArea, glass, silicone, production, quote, sheets, oversized };
}

module.exports = { calculate, groups };
