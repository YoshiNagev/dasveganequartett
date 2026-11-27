import { Resend } from "resend";
import { preorderConfig, getSalesOffer } from "../../data/preorderConfig";

const apiKey = import.meta.env.RESEND_API_KEY;
const fromAddress =
  import.meta.env.ORDER_EMAIL_FROM ||
  "Das Vegane Quartett <bestellung@dasveganequartett.de>";
const replyTo =
  import.meta.env.ORDER_EMAIL_REPLY_TO ||
  "kontakt@dasveganequartett.de";



type Address = {
  line1?: string | null;
  line2?: string | null;
  postal_code?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
};

export type ConfirmationOrder = {
  secondEdition?: boolean;
  is_preorder?: boolean;
  delivery_note?: string;
  processing_note?: string;
  id: string;
  order_number: string;
  quantity: number;
  unit_price_cents: number;
  shipping_cost_cents: number;
  total_cents: number;
  currency: string;
  customer_email: string;
  shipping_name: string | null;
  shipping_address: Address | null;
};

function euro(cents: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function esc(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function country(code?: string | null) {
  if (!code) return "";
  return code.toUpperCase() === "DE" ? "Deutschland" : code.toUpperCase();
}

function lines(order: ConfirmationOrder) {
  const address = order.shipping_address;
  return [
    order.shipping_name,
    address?.line1,
    address?.line2,
    [address?.postal_code, address?.city].filter(Boolean).join(" "),
    address?.state,
    country(address?.country),
  ].filter((value): value is string => Boolean(value?.trim()));
}

function orderWording(order: ConfirmationOrder) {
  const isPreorder = order.is_preorder ?? order.unit_price_cents === preorderConfig.presalePrice * 100;
  const offer = getSalesOffer(new Date(Date.parse(preorderConfig.shopStartsAt) - (isPreorder ? 1 : 0)));
  return {
    name: isPreorder ? "Vorbestellung" : "Bestellung",
    delivery: order.delivery_note || offer.deliveryNote,
    processing: order.processing_note || offer.processingNote,
  };
}

function textVersion(order: ConfirmationOrder) {
  const wording = orderWording(order);
  return `Hallo${order.shipping_name ? ` ${order.shipping_name}` : ""},

vielen Dank für deine ${wording.name}!

Bestellnummer: ${order.order_number}

${order.quantity} × Das Vegane Quartett: ${euro(
    order.quantity * order.unit_price_cents
  )}
Versand: ${euro(order.shipping_cost_cents)}
Gesamt: ${euro(order.total_cents)}

${wording.delivery}
${wording.processing}

Entdecke die 54 Argumente schon vor der Lieferung auf https://dasveganequartett.de/cards

Lieferadresse:
${lines(order).join("\n")}

Ich packe und verschicke dein Quartett persönlich.

Bei Fragen antworte einfach auf diese E-Mail.

Das Vegane Quartett
https://dasveganequartett.de`;
}

function htmlVersion(order: ConfirmationOrder) {
  const address = lines(order).map(esc).join("<br>");
  const wording = orderWording(order);

  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deine ${wording.name}</title>
  <style>
    @media screen and (max-width: 480px) {
      .email-content { padding:24px 18px !important; }
      .email-title { font-size:28px !important; }
    }
  </style>
</head>
<body style="margin:0;background:#f5efe3;color:#302c21;font-family:Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5efe3;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;" bgcolor="#f5efe3">
    <tr>
      <td align="center" style="padding:32px 16px;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#f5efe3;border:1px solid #d4c7b2;border-radius:4px;overflow:hidden;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;" bgcolor="#f5efe3">
          <tr>
            <td class="email-content" style="padding:32px;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">
              <a href="https://dasveganequartett.de" style="display:inline-block;margin-bottom:24px;"><img src="https://dasveganequartett.de/images/brand/dvq-logo-email.png" width="224" height="126" alt="Das Vegane Quartett" style="display:block;border:0;max-width:100%;height:auto;"></a>
              <div style="color:#2d4932;font-size:13px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">${wording.name} bestätigt</div>
              <h1 class="email-title" style="margin:14px 0 0;font-size:36px;line-height:1.25;color:#302c21;font-family:Georgia,Times,serif;">Vielen Dank${order.shipping_name ? ` ${esc(order.shipping_name)}` : ""}!</h1>
              <p style="color:#645d51;font-size:17px;line-height:1.65;font-family:Arial,Helvetica,sans-serif;">Deine Zahlung wurde bestätigt und deine ${wording.name} ist eingegangen.</p>

              <div style="margin-top:22px;padding:18px 20px;background:#f5efe3;border-radius:4px;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">
                <div style="color:#76684f;font-size:13px;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">Bestellnummer</div>
                <div style="margin-top:5px;font-weight:800;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">${esc(order.order_number)}</div>
              </div>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px;border-collapse:collapse;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">
                <tr>
                  <td style="padding:14px 0;border-bottom:1px solid #d4c7b2;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">${order.quantity} × Das Vegane Quartett</td>
                  <td align="right" style="padding:14px 0;border-bottom:1px solid #d4c7b2;font-weight:800;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">${euro(order.quantity * order.unit_price_cents)}</td>
                </tr>
                <tr>
                  <td style="padding:14px 0;border-bottom:1px solid #d4c7b2;color:#645d51;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">Versand</td>
                  <td align="right" style="padding:14px 0;border-bottom:1px solid #d4c7b2;font-weight:800;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">${euro(order.shipping_cost_cents)}</td>
                </tr>
                <tr>
                  <td style="padding:18px 0;font-size:19px;font-weight:800;color:#302c21;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">Gesamt</td>
                  <td align="right" style="padding:18px 0;color:#2d4932;font-size:22px;font-weight:900;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">${euro(order.total_cents)}</td>
                </tr>
              </table>

              <div style="padding:18px 20px;border:1px solid #d4c7b2;border-radius:4px;background:#ece4d5;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">
                <div style="color:#76684f;font-size:12px;font-weight:800;text-transform:uppercase;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">Lieferung</div>
                <div style="margin-top:6px;color:#2d4932;font-size:19px;font-weight:900;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">${esc(wording.delivery)}</div>
                <p style="margin:8px 0 0;font-size:16px;line-height:1.6;">${esc(wording.processing)}</p>
              </div>

              <div style="margin-top:18px;padding:18px 20px;border:1px solid #d4c7b2;border-radius:4px;background:#ece4d5;color:#302c21;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">
                <div style="color:#2d4932;font-size:13px;font-weight:800;text-transform:uppercase;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">Die Karten zum Nachlesen</div>
                <p style="margin:8px 0 0;color:#645d51;line-height:1.6;font-family:Arial,Helvetica,sans-serif;font-size:16px;">Bis dein Deck ankommt, kannst du alle 54 Argumente online entdecken.</p>
                <a href="https://dasveganequartett.de/cards" style="display:inline-block;margin-top:14px;color:#2d4932;padding:12px 18px;background:#2d4932;color:#fffaf0;border-radius:4px;text-decoration:none;font-weight:700;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">Alle Karten entdecken</a>
              </div>

              <h2 style="margin:26px 0 10px;font-size:24px;color:#302c21;font-family:Georgia,Times,serif;line-height:1.6;">Lieferadresse</h2>
              <p style="margin:0;color:#645d51;line-height:1.65;font-family:Arial,Helvetica,sans-serif;font-size:16px;">${address || "Keine Lieferadresse gespeichert."}</p>

              <p style="margin:26px 0 0;color:#645d51;line-height:1.65;font-family:Arial,Helvetica,sans-serif;font-size:16px;">Ich packe und verschicke dein Quartett persönlich. Bei Fragen kannst du einfach auf diese E-Mail antworten.</p>

              <a href="https://dasveganequartett.de/cards" style="display:inline-block;margin-top:26px;padding:13px 18px;border-radius:4px;background:#2d4932;color:#fffaf0;font-weight:900;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;">Alle Argumente öffnen</a>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px;border-top:1px solid #d4c7b2;color:#645d51;font-size:13px;line-height:1.6;font-family:Arial,Helvetica,sans-serif;">
              Das Vegane Quartett · kontakt@dasveganequartett.de<br>
              Für Tiere. Für gute Argumente. Für bessere Gespräche.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function secondEditionMail(order: ConfirmationOrder) {
  const greeting = order.shipping_name ? `Hallo ${order.shipping_name},` : "Hallo,";
  const intro = "Vielen Dank für deine Bestellung! Deine Zahlung ist eingegangen. Du erhältst dein Quartett aus der zweiten Auflage.";
  const shipping = "Ich warte gerade selbst auf die neuen Decks. Sobald sie bei mir eintreffen, packe und verschicke ich die offenen Bestellungen. Ich peile dafür die Zeit rund um Neujahr an. Je nachdem, wann die Decks ankommen, kann ich früher oder später verschicken. Eine Lieferung vor Weihnachten kann ich dir deshalb nicht versprechen.";
  const summary = [
    `Deine Bestellung ${order.order_number}`,
    `${order.quantity} × Das Vegane Quartett · ${euro(order.quantity * order.unit_price_cents)}`,
    `Versand · ${euro(order.shipping_cost_cents)}`,
    `Bereits bezahlt · ${euro(order.total_cents)}`,
  ];
  const address = ["Deine Lieferadresse", ...lines(order)];
  const contact = "Du musst nichts weiter tun. Wenn du zwischendurch ein Update zur zweiten Auflage möchtest oder eine Frage zu deiner Bestellung hast, antworte einfach auf diese Mail.";
  const browse = "Bis dein Deck da ist, kannst du hier schon durch alle 54 Argumentkarten stöbern.";
  const cardsUrl = "https://dasveganequartett.de/cards";
  const closing = ["Liebe Grüße", "Yoshi"];
  const paragraphs = [greeting, intro, shipping, summary.join("\n"), address.join("\n"), contact];
  return {
    subject: `Deine Bestellung ${order.order_number} – Das Vegane Quartett, zweite Auflage`,
    text: [...paragraphs, `${browse} ${cardsUrl}`, closing.join("\n")].join("\n\n"),
    html: `<!doctype html><html lang="de"><body style="margin:0;background:#f5efe3;color:#302c21;font:16px/1.6 Arial,sans-serif">
      <main style="max-width:640px;margin:auto;padding:24px;background:#fffaf0">
        <img src="https://dasveganequartett.de/images/brand/dvq-logo-email.png" width="112" alt="Das Vegane Quartett">
        ${paragraphs.map(p => `<p>${esc(p).replaceAll("\n","<br>")}</p>`).join("")}
        <p><a href="${cardsUrl}">${browse}</a></p>
        <p>${closing.join("<br>")}</p>
      </main></body></html>`,
  };
}

export async function sendOrderConfirmationEmail(
  order: ConfirmationOrder
): Promise<string> {
  if (!apiKey) throw new Error("RESEND_API_KEY fehlt.");
  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send(
    {
      from: fromAddress,
      to: [order.customer_email],
      replyTo,
      ...(order.secondEdition ? secondEditionMail(order) : {
        subject: `Deine ${orderWording(order).name} ${order.order_number}`,
        html: htmlVersion(order),
        text: textVersion(order),
      }),
      tags: [
        { name: "email_type", value: "order_confirmation" },
        {
          name: "order_number",
          value: order.order_number.replaceAll(/[^a-zA-Z0-9_-]/g, "_"),
        },
      ],
    },
    {
      idempotencyKey: `order-confirmation/${order.id}`,
    }
  );

  if (error) {
    throw new Error(`Resend-Fehler: ${error.message}`);
  }

  if (!data?.id) {
    throw new Error("Resend hat keine E-Mail-ID zurückgegeben.");
  }

  return data.id;
}
