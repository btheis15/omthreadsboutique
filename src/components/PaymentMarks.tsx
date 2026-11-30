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
  applepay: { key: "applepay", label: "Apple Pay", svg: box(
      <>
        {/* Apple mark (Simple Icons, CC0), scaled to 11px */}
        <path
          transform="translate(6.5 5.5) scale(0.46)"
          fill="#000"
          d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
        />
        <text x="18.5" y="16" fontSize="9.5" fontWeight="700" fontFamily="Arial, sans-serif" fill="#000">Pay</text>
      </>,
    ),
  },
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
  bch: {
    key: "bch",
    label: "Bitcoin Cash",
    svg: box(
      // Bitcoin Cash circle mark in its official green #0AC18E (bitcoincash.org/graphics; path from Simple Icons, CC0).
      <path
        transform="translate(10 3) scale(0.75)"
        fill="#0AC18E"
        d="m10.84 11.22-.688-2.568c.728-.18 2.839-1.051 3.39.506.27 1.682-1.978 1.877-2.702 2.062zm.289 1.313.755 2.829c.868-.228 3.496-.46 3.241-2.351-.433-1.666-3.125-.706-3.996-.478zM24 12c0 6.627-5.373 12-12 12S0 18.627 0 12 5.373 0 12 0s12 5.373 12 12zm-6.341.661c-.183-1.151-1.441-2.095-2.485-2.202.643-.57.969-1.401.57-2.488-.603-1.368-1.989-1.66-3.685-1.377l-.546-2.114-1.285.332.536 2.108c-.338.085-.685.158-1.029.256L9.198 5.08l-1.285.332.545 2.114c-.277.079-2.595.673-2.595.673l.353 1.377s.944-.265.935-.244c.524-.137.771.125.886.372l1.498 5.793c.018.168-.012.454-.372.551.021.012-.935.241-.935.241l.14 1.605s2.296-.588 2.598-.664l.551 2.138 1.285-.332-.551-2.153c.353-.082.697-.168 1.032-.256l.548 2.141 1.285-.332-.551-2.135c1.982-.482 3.38-1.73 3.094-3.64z"
      />,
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
  if (info.providers.includes("bch")) keys.push("bch");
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
