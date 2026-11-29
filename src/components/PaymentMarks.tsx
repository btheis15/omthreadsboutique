import { getCheckout } from "@/lib/catalog";

/**
 * A quiet "We accept" row under the buy buttons. Only the ways to pay that the
 * shop really takes on this site: it reads the live checkout, so a method switched off
 * in the admin disappears here too. Nothing shows when on-site checkout isn't live
 * (the page then sends shoppers to Etsy). Server-rendered: product pages are cached for everyone.
 */
type Mark = { key: string; label: string; svg: React.ReactNode };

const box = (children: React.ReactNode) => (
  <svg viewBox="0 0 38 24" width="30" height="19" role="img" aria-hidden="true" className="rounded-[3px] ring-1 ring-line">
    <rect width="38" height="24" fill="#fff" />
    {children}
  </svg>
);

const MARKS: Record<string, Mark> = {
  visa: { key: "visa", label: "Visa", svg: box(<text x="19" y="16" textAnchor="middle" fontSize="11" fontWeight="800" fontStyle="italic" fontFamily="Arial, sans-serif" fill="#1A1F71">VISA</text>) },
  mastercard: {
    key: "mastercard",
    label: "Mastercard",
    svg: box(
      <>
        <circle cx="15" cy="12" r="7" fill="#EB001B" />
        <circle cx="23" cy="12" r="7" fill="#F79E1B" fillOpacity="0.9" />
      </>,
    ),
  },
  amex: { key: "amex", label: "American Express", svg: box(<><rect x="3" y="3" width="32" height="18" rx="2" fill="#2E77BC" /><text x="19" y="15.5" textAnchor="middle" fontSize="8" fontWeight="800" fontFamily="Arial, sans-serif" fill="#fff">AMEX</text></>) },
  discover: { key: "discover", label: "Discover", svg: box(<><text x="19" y="13" textAnchor="middle" fontSize="5.2" fontWeight="800" fontFamily="Arial, sans-serif" fill="#231F20">DISCOVER</text><path d="M0 19 Q22 17 38 8 V24 H0Z" fill="#F58220" /></>) },
  applepay: { key: "applepay", label: "Apple Pay", svg: box(<text x="19" y="16" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="Arial, sans-serif" fill="#000">Pay</text>) },
  googlepay: {
    key: "googlepay",
    label: "Google Pay",
    svg: box(
      <text x="19" y="16" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="Arial, sans-serif">
        <tspan fill="#4285F4">G</tspan>
        <tspan fill="#5F6368"> Pay</tspan>
      </text>,
    ),
  },
  paypal: {
    key: "paypal",
    label: "PayPal",
    svg: box(
      <text x="19" y="16" textAnchor="middle" fontSize="9.5" fontWeight="800" fontStyle="italic" fontFamily="Arial, sans-serif">
        <tspan fill="#003087">Pay</tspan>
        <tspan fill="#009CDE">Pal</tspan>
      </text>,
    ),
  },
  venmo: { key: "venmo", label: "Venmo", svg: box(<text x="19" y="16" textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="Arial, sans-serif" fill="#3D95CE">venmo</text>) },
};

export async function PaymentMarks() {
  const info = await getCheckout();
  if (info?.mode !== "live") return null;
  const keys: string[] = [];
  if (info.providers.includes("stripe")) {
    keys.push("visa", "mastercard", "amex", "discover");
    if (info.stripe?.express) keys.push("applepay", "googlepay");
  }
  if (info.providers.includes("paypal")) keys.push("paypal");
  if (info.providers.includes("venmo")) keys.push("venmo");
  if (!keys.length) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-muted">
      <span>We accept</span>
      <ul className="flex flex-wrap items-center gap-1.5 opacity-80" aria-label="Accepted payment methods">
        {keys.map((k) => (
          <li key={k} title={MARKS[k].label}>
            <span className="sr-only">{MARKS[k].label}</span>
            {MARKS[k].svg}
          </li>
        ))}
      </ul>
    </div>
  );
}
