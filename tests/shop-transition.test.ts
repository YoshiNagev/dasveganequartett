import { test } from "node:test";
import assert from "node:assert/strict";
import { getSalesOffer, calculatePreorderTotal } from "../src/data/preorderConfig.ts";

test("Vorverkauf endet exakt um Mitternacht deutscher Zeit", () => {
  const before = getSalesOffer(new Date("2026-11-19T22:59:59.999Z"));
  const after = getSalesOffer(new Date("2026-11-19T23:00:00.000Z"));
  assert.equal(before.unitPrice, 12);
  assert.equal(before.navigationLabel, "Vorbestellen");
  assert.equal(after.unitPrice, 14);
  assert.equal(after.navigationLabel, "Shop");
  assert.equal(after.isPreorder, false);
});

test("Alle Bestellmengen enthalten genau einmal Versand", () => {
  const before = new Date("2026-11-19T12:00:00Z");
  const after = new Date("2026-11-20T12:00:00Z");
  const quantities = [1, 2, 3, 4] as const;
  assert.deepEqual(quantities.map(q => calculatePreorderTotal(q, before).total), [15, 27, 39, 51]);
  assert.deepEqual(quantities.map(q => calculatePreorderTotal(q, after).total), [17, 31, 45, 59]);
});

test("Historische Preisabfragen bleiben nach dem Shopstart möglich", () => {
  const after = getSalesOffer(new Date("2026-12-01T00:00:00Z"));
  const historical = getSalesOffer(new Date("2026-11-18T00:00:00Z"));
  assert.equal(after.unitPrice, 14);
  assert.equal(historical.unitPrice, 12);
  assert.match(historical.deliveryNote, /20. November 2026/);
});

test("Shop nennt Lieferfrist und Bearbeitungszeit getrennt", () => {
  const offer = getSalesOffer(new Date("2026-11-20T00:00:00Z"));
  assert.match(offer.deliveryNote, /9 Arbeitstagen nach Zahlungseingang/);
  assert.match(offer.processingNote, /6 Arbeitstage/);
  assert.match(offer.processingNote, /Montag bis Freitag/);
  assert.doesNotMatch(offer.deliveryNote, /Vorbestellung|Versand ab/);
});

test("Neue Bestellungen zeigen den Hinweis zur Bearbeitung rund um Weihnachten", () => {
  const before = getSalesOffer(new Date("2026-11-21T22:59:59Z"));
  const after = getSalesOffer(new Date("2026-11-21T23:00:00Z"));
  assert.equal(before.extendedDelivery, false);
  assert.equal(after.extendedDelivery, true);
  assert.match(after.deliveryNote, /bis zu zwei Wochen nach Weihnachten bearbeiten/);
  assert.match(after.deliveryNote, /Vor Weihnachten ist also auch noch möglich/);
  assert.doesNotMatch(after.processingNote, /Arbeitstage/);
});
