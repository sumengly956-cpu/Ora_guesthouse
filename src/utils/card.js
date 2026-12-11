// Card helpers for the demo checkout. Nothing here is ever saved: the full number and the
// security code live only in the form while the person types, as with a real payment provider.

export const BRANDS = { visa: "Visa", mastercard: "Mastercard", amex: "American Express" };
export const brandLabel = (brand) => BRANDS[brand] ?? "Card";

export const onlyDigits = (v) => String(v ?? "").replace(/\D/g, "");

export const detectBrand = (number) => {
  const d = onlyDigits(number);
  if (d.startsWith("4")) return "visa";
  if (/^3[47]/.test(d)) return "amex";
  const first4 = Number(d.slice(0, 4));
  if (/^5[1-5]/.test(d) || (d.length >= 4 && first4 >= 2221 && first4 <= 2720)) return "mastercard";
  return null;
};

export const formatNumber = (value) => {
  const brand = detectBrand(value);
  const d = onlyDigits(value).slice(0, brand === "amex" ? 15 : 16);
  const groups = brand === "amex" ? [4, 6, 5] : [4, 4, 4, 4];
  const parts = [];
  let i = 0;
  for (const size of groups) {
    if (i >= d.length) break;
    parts.push(d.slice(i, i + size));
    i += size;
  }
  return parts.join(" ");
};

export const formatExpiry = (value) => {
  const d = onlyDigits(value).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

// Luhn check: the checksum every real card number passes
export const luhn = (number) => {
  const d = onlyDigits(number);
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return d.length > 0 && sum % 10 === 0;
};

// Returns "" when the card details look valid, otherwise a message for the person
export const validateCard = ({ number, name, expiry, cvc }, now = new Date()) => {
  const brand = detectBrand(number);
  const digits = onlyDigits(number);
  if (!brand) return "Enter a valid Visa, Mastercard or American Express card number.";
  if (digits.length !== (brand === "amex" ? 15 : 16) || !luhn(digits)) return "That card number is not valid. Check it and try again.";
  if (String(name ?? "").trim().length < 2) return "Enter the name shown on the card.";
  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry ?? "");
  if (!m) return "Enter the expiry date as MM/YY.";
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) return "This card has expired.";
  if (year > now.getFullYear() + 20) return "Check the expiry date.";
  if (onlyDigits(cvc).length !== (brand === "amex" ? 4 : 3)) return `Enter the ${brand === "amex" ? "4" : "3"}-digit security code.`;
  return "";
};

// Demo cards (like the test cards payment providers publish). Any other valid number succeeds.
export const TEST_CARDS = [
  { number: "4242 4242 4242 4242", note: "Visa, succeeds" },
  { number: "5555 5555 5555 4444", note: "Mastercard, succeeds" },
  { number: "4000 0000 0000 3220", note: "Asks for bank verification (code 123456)" },
  { number: "4000 0000 0000 0002", note: "Declined" },
  { number: "4000 0000 0000 9995", note: "Insufficient funds" },
];
