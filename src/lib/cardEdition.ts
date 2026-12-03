export const editionCookie = "dvq-card-edition";
export type CardEdition = "1" | "2";

export function readEdition(value?: string): CardEdition {
  return value === "1" ? "1" : "2";
}

export function cardImageUrl(id: number, edition: CardEdition) {
  const name = `card-${String(id).padStart(2, "0")}`;
  return edition === "1" ? `/images/cards/${name}.png` : `/images/cards/auflage-2/${name}.webp`;
}
