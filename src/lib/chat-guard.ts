// Client-side safety check for the chat: stops a card number from being sent. The server also masks them; this
// just spares the shopper from ever sending one.

const luhn = (digits: string) => {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = digits.charCodeAt(digits.length - 1 - i) - 48;
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
};

/** True when the text holds a card-like number: 13 to 19 digits (single spaces or dashes allowed) that pass the Luhn check. */
export function hasCardNumber(text: string): boolean {
  // Runs of digit groups joined by one space or dash, e.g. "4111 1111 1111 1111" or "4111-1111-1111-1111".
  for (const run of text.match(/\d+(?:[ -]\d+)*/g) ?? []) {
    const groups = run.split(/[ -]/);
    // Every stretch of neighbouring groups, so "order 55 4111 1111 1111 1111" still counts.
    for (let a = 0; a < groups.length; a++) {
      let digits = "";
      for (let b = a; b < groups.length; b++) {
        digits += groups[b];
        if (digits.length > 19) break;
        if (digits.length >= 13 && luhn(digits)) return true;
      }
    }
  }
  return false;
}

export const CARD_WARNING = "For your safety, please don't share card numbers in chat — checkout is secure.";
