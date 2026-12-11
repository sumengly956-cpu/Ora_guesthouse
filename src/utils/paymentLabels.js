import { brandLabel } from "./card";

export const isCard = (p) => p.method === "CARD";

// "Cash" or "Visa •••• 4242"
export const methodLabel = (p) => (isCard(p) ? `${brandLabel(p.cardBrand)} •••• ${p.cardLast4}` : "Cash");
