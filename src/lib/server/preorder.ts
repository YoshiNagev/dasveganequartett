import {
  preorderConfig,
  getSalesOffer,
  type AllowedPreorderQuantity,
} from "../../data/preorderConfig";

export class PreorderValidationError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "PreorderValidationError";
    this.status = status;
  }
}

export type ServerPreorderQuote = {
  quantity: AllowedPreorderQuantity;
  unitPriceCents: number;
  subtotalCents: number;
  shippingCostCents: number;
  totalCents: number;
  currency: "eur";
  estimatedShippingDate: string;
  secondEdition: boolean;
  isPreorder: boolean;
  deliveryNote: string;
  processingNote: string;
  pricedAt: string;
};

export function parsePreorderQuantity(
  input: unknown
): AllowedPreorderQuantity {
  if (
    typeof input !== "number" ||
    !Number.isInteger(input) ||
    !preorderConfig.allowedQuantities.includes(
      input as AllowedPreorderQuantity
    )
  ) {
    throw new PreorderValidationError(
      "Die Bestellmenge muss 1, 2, 3 oder 4 Decks betragen."
    );
  }

  return input as AllowedPreorderQuantity;
}

export function createServerPreorderQuote(
  input: unknown,
  now: Date = new Date()
): ServerPreorderQuote {
  const quantity = parsePreorderQuantity(input);

  const offer = getSalesOffer(now);
  const unitPriceCents = Math.round(offer.unitPrice * 100);
  const shippingCostCents = Math.round(
    preorderConfig.shippingCost * 100
  );
  const subtotalCents = quantity * unitPriceCents;
  const totalCents = subtotalCents + shippingCostCents;

  return {
    quantity,
    isPreorder: offer.isPreorder,
    secondEdition: offer.secondEdition,
    deliveryNote: offer.deliveryNote,
    processingNote: offer.processingNote,
    pricedAt: now.toISOString(),
    unitPriceCents,
    subtotalCents,
    shippingCostCents,
    totalCents,
    currency: "eur",
    estimatedShippingDate: offer.secondEdition ? "Voraussichtlich rund um Neujahr 2027" : preorderConfig.estimatedShippingDate,
  };
}
