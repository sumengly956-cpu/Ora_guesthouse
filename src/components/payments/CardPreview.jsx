import { detectBrand, onlyDigits } from "../../utils/card";

const themes = {
  visa: "from-[#1a1f71] via-[#243a9b] to-[#3b5bdb]",
  mastercard: "from-[#2b2b33] via-[#3a2a2a] to-[#7a1f1f]",
  amex: "from-[#0b5f78] via-[#127a96] to-[#2aa3c2]",
  none: "from-stone-700 via-stone-600 to-stone-500",
};

function Logo({ brand }) {
  if (brand === "visa") return <span className="text-2xl font-black italic tracking-tight">VISA</span>;
  if (brand === "amex") return <span className="rounded border border-white/80 px-1.5 text-[10px] font-bold leading-4 tracking-wider">AMEX</span>;
  if (brand === "mastercard") {
    return (
      <span className="relative inline-block h-7 w-11" aria-label="Mastercard">
        <span className="absolute left-0 top-0 h-7 w-7 rounded-full bg-red-500/90" />
        <span className="absolute right-0 top-0 h-7 w-7 rounded-full bg-amber-400/90 mix-blend-screen" />
      </span>
    );
  }
  return null;
}

// A card graphic that fills in while the person types. It flips to the back for the security code.
export default function CardPreview({ number, name, expiry, cvc, showBack }) {
  const brand = detectBrand(number);
  const digits = onlyDigits(number);
  const slots = brand === "amex" ? [4, 6, 5] : [4, 4, 4, 4];
  let i = 0;
  const groups = slots.map((size) => {
    const part = digits.slice(i, i + size);
    i += size;
    return part.padEnd(size, "•");
  });
  const face = `absolute inset-0 rounded-2xl bg-gradient-to-br p-5 text-white shadow-lg ${themes[brand ?? "none"]}`;
  const hidden = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };

  return (
    <div className="mx-auto w-full max-w-[22rem]" style={{ perspective: "1000px" }} aria-hidden="true">
      <div
        className="relative aspect-[1.586] transition-transform duration-500"
        style={{ transformStyle: "preserve-3d", transform: showBack ? "rotateY(180deg)" : "none" }}
      >
        <div className={face} style={hidden}>
          <div className="flex items-start justify-between">
            <span className="h-8 w-11 rounded-md bg-gradient-to-br from-amber-200 to-amber-400 ring-1 ring-black/10" />
            <Logo brand={brand} />
          </div>
          <p className="mt-6 font-mono text-[1.15rem] tracking-[0.12em] drop-shadow">{groups.join(" ")}</p>
          <div className="mt-5 flex items-end justify-between gap-3 text-xs">
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-wider text-white/70">Card holder</p>
              <p className="truncate font-medium uppercase tracking-wide">{name?.trim() || "Full name"}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-white/70">Expires</p>
              <p className="font-medium">{expiry || "MM/YY"}</p>
            </div>
          </div>
        </div>

        <div className={`${face} !p-0`} style={{ ...hidden, transform: "rotateY(180deg)" }}>
          <div className="mt-6 h-10 bg-black/80" />
          <div className="mx-5 mt-5 flex items-center gap-2">
            <div className="h-9 flex-1 rounded bg-white/85" />
            <div className="w-14 rounded bg-white px-2 py-2 text-center font-mono text-sm font-semibold text-stone-800">
              {cvc || "•••"}
            </div>
          </div>
          <div className="mx-5 mt-4 flex justify-end"><Logo brand={brand} /></div>
        </div>
      </div>
    </div>
  );
}
