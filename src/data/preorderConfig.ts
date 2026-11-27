export const preorderConfig = {
  presalePrice: 12,
  regularPrice: 14,
  shippingCost: 3,
  allowedQuantities: [1, 2, 3, 4],
  // Midnight in Germany (CET), independent of the server's timezone.
  shopStartsAt: "2026-11-20T00:00:00+01:00",
  estimatedShippingDate: "20. November 2026",
  processingWorkdays: 6,
  deliveryWorkdays: 9,
  extendedDeliveryStartsAt: "2026-11-22T00:00:00+01:00",
  secondEditionStartsAt: "2026-11-27T00:00:00+01:00",
  preorderOpen: true,
  contactEmail: "kontakt@dasveganequartett.de",
} as const;

export type AllowedPreorderQuantity =
  (typeof preorderConfig.allowedQuantities)[number];

export function getSalesOffer(now: Date = new Date()) {
  const isPreorder = now.getTime() < Date.parse(preorderConfig.shopStartsAt);
  const unitPrice = isPreorder ? preorderConfig.presalePrice : preorderConfig.regularPrice;
  const extendedDelivery = now.getTime() >= Date.parse(preorderConfig.extendedDeliveryStartsAt);
  const secondEdition = now.getTime() >= Date.parse(preorderConfig.secondEditionStartsAt);
  const deliveryNote = isPreorder
    ? `Vorbestellung. Versand ab ${preorderConfig.estimatedShippingDate}.`
    : secondEdition
    ? "Die erste Auflage ist ausverkauft – du bestellst jetzt die zweite Auflage."
    : extendedDelivery
    ? "Das Lager ist fast leer, die zweite Auflage ist unterwegs! Es kann sein, dass ich deine Bestellung erst bis zu zwei Wochen nach Weihnachten bearbeiten kann, eine genaue Zeit kann ich leider nicht angeben. Vor Weihnachten ist also auch noch möglich."
    : `Lieferung innerhalb Deutschlands innerhalb von ${preorderConfig.deliveryWorkdays} Arbeitstagen nach Zahlungseingang.`;
  const processingNote = secondEdition
    ? "Mein Lager ist leer. Sobald die neuen Decks bei mir eintreffen, packe und verschicke ich die offenen Bestellungen. Ich peile für den Versand die Zeit rund um Neujahr an. Wenn die Decks früh genug eintreffen, kann ich noch vor Weihnachten verschicken. Es kann aber auch später werden. Falls du das Quartett verschenken möchtest, plane bitte ohne feste Zusage für Heiligabend."
    : extendedDelivery
    ? "Die Angabe bezieht sich auf die Bearbeitung deiner Bestellung."
    : `Ich verschicke in der Regel freitags oder montags. Die Bearbeitung bis zur Übergabe an DHL dauert bis zu ${preorderConfig.processingWorkdays} Arbeitstage. Arbeitstage sind Montag bis Freitag, ausgenommen Feiertage.`;

  return {
    isPreorder,
    unitPrice,
    extendedDelivery,
    secondEdition,
    navigationLabel: isPreorder ? "Vorbestellen" : "Shop",
    deliveryNote,
    processingNote,
  };
}

export function calculatePreorderTotal(
  quantity: AllowedPreorderQuantity,
  now: Date = new Date()
) {
  const subtotal = quantity * getSalesOffer(now).unitPrice;
  const shipping = preorderConfig.shippingCost;
  return { subtotal, shipping, total: subtotal + shipping };
}
