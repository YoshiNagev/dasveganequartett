import CardImage from "./CardImage";
import EditionPicker, { useCardEdition } from "./EditionPicker";
import type { CardEdition } from "../../lib/cardEdition";

type Props = { id: number; title: string; category: string; initialEdition: CardEdition };

export default function DetailCardImage({ id, title, category, initialEdition }: Props) {
  const selection = useCardEdition(initialEdition);
  return <>
    <CardImage id={id} title={title} category={category} edition={selection.edition}
      priority alt={`Karte ${id}, ${selection.edition}. Auflage: ${title}`} />
    <figcaption><EditionPicker {...selection} /></figcaption>
  </>;
}
