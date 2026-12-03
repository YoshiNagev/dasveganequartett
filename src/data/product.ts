import { getSalesOffer } from "./preorderConfig";

export const product = {
  siteName: "Das Vegane Quartett",
  domain: "dasveganequartett.de",
  name: "Das Vegane Quartett",
  get price() { return `${getSalesOffer().unitPrice.toFixed(2).replace(".", ",")} €`; },
  get deliveryNote() { return getSalesOffer().deliveryNote; },
  contents: ["54 Karten", "Deckkarte"],
  get preorderCta() { return getSalesOffer().isPreorder ? "Jetzt vorbestellen" : "Zum Shop"; },
  stripePriceId: import.meta.env.PUBLIC_STRIPE_PRICE_ID ?? "",
} as const;
