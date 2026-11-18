import { useEffect, useState } from "react";
import {
  preorderConfig,
  type getSalesOffer,
  type AllowedPreorderQuantity,
} from "../../data/preorderConfig";
import { supabase } from "../../lib/supabaseClient";

type Quote = {
  quantity: AllowedPreorderQuantity;
  unitPriceCents: number;
  subtotalCents: number;
  shippingCostCents: number;
  totalCents: number;
  currency: "eur";
  estimatedShippingDate: string;
  isPreorder: boolean;
  deliveryNote: string;
  processingNote: string;
  pricedAt: string;
};

type ConnectedAccount = {
  email: string;
  nickname: string;
  accessToken: string;
  hasFullAccess: boolean;
};

function formatCents(value: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(value / 100);
}

export default function PreorderConfigurator({ initialOffer }: { initialOffer: ReturnType<typeof getSalesOffer> }) {
  const [quoteVersion, setQuoteVersion] = useState(0);
  const [quantity, setQuantity] = useState<AllowedPreorderQuantity>(1);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [account, setAccount] = useState<ConnectedAccount | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(true);

  const checkoutEnabled = preorderConfig.preorderOpen;
  const isPreorder = quote?.isPreorder ?? initialOffer.isPreorder;
  const unitPriceCents = quote?.unitPriceCents ?? initialOffer.unitPrice * 100;

  useEffect(() => {
    const refreshQuote = () => setQuoteVersion(value => value + 1);
    window.addEventListener("focus", refreshQuote);
    return () => window.removeEventListener("focus", refreshQuote);
  }, []);

  useEffect(() => {
    if (!quote?.isPreorder) return;
    const remaining = Date.parse(preorderConfig.shopStartsAt) - Date.parse(quote.pricedAt);
    const timer = window.setTimeout(
      () => setQuoteVersion(value => value + 1),
      Math.min(Math.max(remaining + 100, 100), 2_147_483_647)
    );
    return () => window.clearTimeout(timer);
  }, [quote]);

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;

      if (!session) {
        setAccount(null);
        setLoadingAccount(false);
        return;
      }

      const [{ data: profile }, { data: hasFullAccess }] = await Promise.all([
        supabase
          .from("profiles")
          .select("nickname")
          .eq("id", session.user.id)
          .maybeSingle(),
        supabase.rpc("has_dvq_access"),
      ]);

      if (!active) return;

      setAccount({
        email: session.user.email ?? "Angemeldetes Profil",
        nickname: profile?.nickname ?? "Profil",
        accessToken: session.access_token,
        hasFullAccess: hasFullAccess === true,
      });
      setLoadingAccount(false);
    }

    loadAccount();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => loadAccount());

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadQuote() {
      setLoadingQuote(true);
      setErrorMessage("");

      try {
        const response = await fetch("/api/preorder/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity }),
          signal: controller.signal,
        });

        const result = (await response.json()) as {
          quote?: Quote;
          error?: string;
        };

        if (!response.ok || !result.quote) {
          throw new Error(
            result.error ?? "Der Preis konnte nicht geladen werden."
          );
        }

        setQuote(result.quote);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setQuote(null);
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Der Preis konnte nicht geladen werden."
        );
      } finally {
        if (!controller.signal.aborted) setLoadingQuote(false);
      }
    }

    loadQuote();
    return () => controller.abort();
  }, [quantity, quoteVersion]);

  async function startCheckout() {
    if (!quote || quote.quantity !== quantity || loadingQuote || !account || startingCheckout || !checkoutEnabled) return;

    setStartingCheckout(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/preorder/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${account.accessToken}`,
        },
        body: JSON.stringify({ quantity, expectedTotalCents: quote.totalCents }),
      });

      const result = (await response.json()) as {
        checkoutUrl?: string;
        quote?: Quote;
        error?: string;
      };

      if (response.status === 409 && result.quote) {
        setQuote(result.quote);
      }

      if (!response.ok || !result.checkoutUrl) {
        throw new Error(
          result.error ?? "Der Checkout konnte nicht gestartet werden."
        );
      }

      window.location.assign(result.checkoutUrl);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Der Checkout konnte nicht gestartet werden."
      );
      setStartingCheckout(false);
    }
  }

  return (
    <div className="preorder-configurator">
      <div className="presale-badge">{checkoutEnabled ? (isPreorder ? "Dein Quartett vorbestellen" : "Dein Quartett bestellen") : "Bestellungen aktuell geschlossen"}</div>

      <div className="price-row">
        <div>
          <span className="price-label">{isPreorder ? "Vorverkaufspreis pro Deck" : "Preis pro Deck"}</span>
          <strong className="current-price">
            {formatCents(unitPriceCents)}
          </strong>
        </div>

        {isPreorder && <div className="regular-price-box">
          <span>Später</span>
          <strong>
            {preorderConfig.regularPrice.toFixed(2).replace(".", ",")} €
          </strong>
          <small>pro Deck</small>
        </div>}
      </div>

      <fieldset className="quantity-field">
        <legend>Anzahl der Decks</legend>

        <div className="quantity-options" role="radiogroup" aria-label="Anzahl der Decks">
          {preorderConfig.allowedQuantities.map((amount) => {
            const isSelected = quantity === amount;
            const previewTotal =
              amount * unitPriceCents / 100 + preorderConfig.shippingCost;

            return (
              <label key={amount} className={isSelected ? "quantity-option is-selected" : "quantity-option"}>
                <input type="radio" name="deck-quantity" value={amount} checked={isSelected}
                  disabled={startingCheckout} onChange={() => setQuantity(amount)} />
                <span className="quantity-option-number">{amount}</span>
                <span className="quantity-option-label">{amount === 1 ? "Deck" : "Decks"}</span>
                <small>{previewTotal.toFixed(2).replace(".", ",")} € gesamt</small>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="order-summary" aria-live="polite" aria-busy={loadingQuote}>
        {loadingQuote ? (
          <p className="quote-status">Preis wird sicher berechnet …</p>
        ) : quote ? (
          <>
            <div>
              <span>{quote.quantity} {quote.quantity === 1 ? "Deck" : "Decks"}</span>
              <strong>{formatCents(quote.subtotalCents)}</strong>
            </div>
            <div>
              <span>Versand</span>
              <strong>{formatCents(quote.shippingCostCents)}</strong>
            </div>
            <div className="order-total">
              <span>Gesamt</span>
              <strong>{formatCents(quote.totalCents)}</strong>
            </div>
          </>
        ) : null}
      </div>

      <section className="checkout-account" aria-live="polite">
        <span>Digitaler Zugang für</span>
        {loadingAccount ? (
          <p>Profil wird geprüft …</p>
        ) : account ? (
          <div>
            <strong>{account.nickname}</strong>
            <small>{account.email}</small>
            <a href="/account/login?returnTo=%2Fshop">Anderes Profil verwenden</a>
          </div>
        ) : (
          <div>
            <strong>Bitte zuerst einloggen</strong>
            <small>
              Dein Kauf schaltet alle 54 Argumente und den Käuferbereich frei.
            </small>
            <div className="checkout-account-actions">
              <a href="/account/login?returnTo=%2Fshop">Einloggen</a>
              <a href="/account/register?returnTo=%2Fshop">Profil erstellen</a>
            </div>
          </div>
        )}
      </section>

      <details className="digital-access-info"><summary>Digitaler Zugang &amp; Verschenken</summary>
        <strong>
          {account?.hasFullAccess
            ? "Du hast bereits einen eigenen Zugang"
            : "Der erste digitale Zugang gehört zunächst dir"}
        </strong>
        {account?.hasFullAccess ? (
          <p>
            Der erste Zugang aus dieser neuen Bestellung wird zusätzlich für
            dein Profil aktiviert. Du kannst ihn danach unter <a href="/account/access">Zugänge</a>
            {" "}verschenken; dein bisheriger Zugang bleibt dabei aktiv.
          </p>
        ) : (
          <p>
            Nach erfolgreicher Zahlung wird der erste Zugang automatisch für
            das oben angezeigte Profil aktiviert. Kaufst du das Deck als
            Geschenk, kannst du auch diesen eigenen Zugang anschließend unter{" "}
            <a href="/account/access">Zugänge</a> per Geschenklink weitergeben.
            Bis du den Geschenklink erzeugst, hast du selbst den vollständigen
            Zugriff. Beim Erzeugen wird der Zugang von deinem Profil gelöst;
            beim Einlösen wechselt er zur beschenkten Person.
          </p>
        )}
        {quantity > 1 && (
          <p>
            {quantity === 2
              ? "Für das zweite Deck entsteht ein weiterer freier Zugang."
              : `Für die übrigen ${quantity - 1} Decks entstehen ${quantity - 1} weitere freie Zugänge.`}{" "}
            {quantity === 2 ? "Diesen" : "Diese"} kannst du verschenken, ohne
            deinen eigenen Zugang abzugeben.
          </p>
        )}
      </details>

      {errorMessage && (
        <p className="checkout-error" role="alert">{errorMessage}</p>
      )}

      <p className="shipping-note">
        Die Versandkosten betragen pauschal <strong>
          {preorderConfig.shippingCost.toFixed(2).replace(".", ",")} €
        </strong> pro Bestellung, unabhängig von der Stückzahl.
      </p>

      <p className="shipping-note">
        <strong>{quote?.deliveryNote ?? initialOffer.deliveryNote}</strong>{" "}
        {quote?.processingNote ?? initialOffer.processingNote}
      </p>

      <button
        className="checkout-button"
        type="button"
        disabled={!checkoutEnabled || loadingQuote || loadingAccount || startingCheckout || !quote || quote.quantity !== quantity || !account}
        onClick={startCheckout}
      >
        {startingCheckout
          ? "Stripe wird geöffnet …"
          : preorderConfig.preorderOpen
            ? account ? "Zur Kasse" : "Zum Bezahlen einloggen"
            : "Bestellungen aktuell geschlossen"}
      </button>

      <p className="checkout-hint">
        Die Zahlung wird sicher über Stripe Checkout verarbeitet.
      </p>

      <div className="bulk-order-note">
        <strong>Mehr als vier Decks benötigt?</strong>
        <p>
          Größere Bestellungen sind auf Anfrage möglich, zum Beispiel für Schulen,
          Vereine, Veranstaltungen oder Verkaufsstände.
        </p>
        <a href={`mailto:${preorderConfig.contactEmail}`}>
          Größere Stückzahl anfragen
        </a>
      </div>
    </div>
  );
}
