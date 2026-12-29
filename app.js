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

if (typeof module !== "undefined") module.exports = { calculate, groups };

if (typeof document !== "undefined") {
  const byId = id => document.getElementById(id);
  const form = byId("calculator");
  const format = digits => new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  });
  const decimal = format(2);
  const areaFormat = format(3);
  const whole = format(0);
  const money = value => decimal.format(value) + " TL";
  const fields = [];

  for (const [group, entries] of Object.entries(groups)) {
    for (const [name, title, initial, unit, positive] of entries) {
      const label = document.createElement("label");
      label.textContent = title;
      const field = document.createElement("span");
      field.className = "field";
      const input = document.createElement("input");
      input.name = name;
      input.inputMode = name === "count" ? "numeric" : "decimal";
      input.value = initial;
      if (unit) input.setAttribute("aria-label", title + " (" + unit + ")");
      const suffix = document.createElement("small");
      suffix.textContent = unit;
      suffix.setAttribute("aria-hidden", "true");
      field.append(input, suffix);
      label.append(field);
      byId(group).append(label);
      fields.push({ input, name, title, positive });
    }
  }

  function rows(id, pairs) {
    const list = byId(id);
    list.replaceChildren();
    for (const [label, value] of pairs) {
      const row = document.createElement("div");
      row.className = "kv";
      const term = document.createElement("dt");
      const definition = document.createElement("dd");
      term.textContent = label;
      definition.textContent = value;
      row.append(term, definition);
      list.append(row);
    }
  }

  function render() {
    const values = {};
    let error = "";
    for (const { input, name, title, positive } of fields) {
      const raw = input.value.trim();
      const value = /^(?:\d+(?:[,.]\d*)?|[,.]\d+)$/.test(raw) ? Number(raw.replace(",", ".")) : NaN;
      const invalid = !Number.isFinite(value) || (positive && value <= 0)
        || (name === "count" && !Number.isSafeInteger(value));
      input.setAttribute("aria-invalid", String(invalid));
      if (invalid && !error) error = name === "count" ? "Pozitif bir tam adet gir." : title + " alanını kontrol et.";
      values[name] = value;
    }
    const result = error ? null : calculate(values);
    if (!error && !result) error = "Uzunluk ve genişlik iki cam kalınlığının toplamından büyük olmalı.";
    if (!error && ![result.quote, result.sheets].every(Number.isFinite)) error = "Girilen değerler hesaplama aralığını aşıyor.";

    byId("error").hidden = !error;
    byId("error").textContent = error;
    byId("cuts").replaceChildren();
    if (error) {
      byId("quote").textContent = "—";
      rows("single", [["Tek akvaryum fiyatı", "—"]]);
      byId("costs").replaceChildren();
      byId("sheet-note").textContent = "";
      return;
    }

    const { count } = values;
    byId("quote").textContent = money(result.quote);
    rows("single", [["Tek akvaryum fiyatı", money(result.quote / count)]]);
    rows("costs", [
      ["Toplam üretim maliyeti", money(result.production)],
      ["Tek akvaryum üretim maliyeti", money(result.production / count)],
      ["Cam maliyeti", money(result.glass)], ["Tek akvaryum cam maliyeti", money(result.glass / count)],
      ["Silikon maliyeti", money(result.silicone)],
      ["Toplam cam alanı", areaFormat.format(result.area) + " m²"],
      ["Fire dahil cam alanı", areaFormat.format(result.wasteArea) + " m²"],
      ["Tahmini levha adedi", result.oversized ? "Parça sığmıyor" : whole.format(Math.max(1, result.sheets))]
    ]);
    byId("sheet-note").textContent = result.oversized
      ? "En az bir parça seçilen levhaya sığmıyor."
      : "Levha adedi alana göre tahmindir. Kesim yerleşimine göre değişebilir.";
    for (const [name, a, b] of result.parts) {
      const row = byId("cuts").insertRow();
      const header = document.createElement("th");
      header.scope = "row";
      header.textContent = name;
      row.append(header);
      row.insertCell().textContent = decimal.format(a) + " × " + decimal.format(b);
      row.insertCell().textContent = whole.format(count);
    }
  }

  form.addEventListener("input", render);
  form.addEventListener("submit", event => event.preventDefault());
  render();
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(console.warn);
  }
}
