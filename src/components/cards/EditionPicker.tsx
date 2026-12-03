import { useState } from "react";
import { editionCookie, readEdition, type CardEdition } from "../../lib/cardEdition";

export function useCardEdition(initialEdition: CardEdition) {
  const [edition, setEdition] = useState(initialEdition);
  function selectEdition(value: CardEdition) {
    document.cookie = `${editionCookie}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setEdition(value);
  }
  return { edition, selectEdition };
}

export default function EditionPicker({ edition, selectEdition }: ReturnType<typeof useCardEdition>) {
  return <label className="ec-edition">Kartendesign
    <select value={edition} onChange={event => selectEdition(readEdition(event.target.value))}>
      <option value="1">1. Auflage</option>
      <option value="2">2. Auflage</option>
    </select>
  </label>;
}
