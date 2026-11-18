import { getSalesOffer } from "./preorderConfig";

export const product = {
  siteName: "Das Vegane Quartett",
  domain: "dasveganequartett.de",
  name: "Das Quartett der Argumente (gegen Veganismus)",
  get price() { return `${getSalesOffer().unitPrice.toFixed(2).replace(".", ",")} €`; },
  get deliveryNote() { return getSalesOffer().deliveryNote; },
  contents: ["54 Argumentkarten", "Deckkarte"],
  get preorderCta() { return getSalesOffer().isPreorder ? "Jetzt vorbestellen" : "Zum Shop"; },
  stripePriceId: import.meta.env.PUBLIC_STRIPE_PRICE_ID ?? "",
} as const;
