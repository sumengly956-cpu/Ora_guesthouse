import { useEffect } from "react";
import { hotel } from "../data/hotel";
import SafeImage from "./SafeImage";
export default function Lightbox({ index, onChange, onClose }) {
    const total = hotel.images.length;
    const prev = () => onChange((index - 1 + total) % total);
    const next = () => onChange((index + 1) % total);
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape")
                onClose();
            if (e.key === "ArrowLeft")
                onChange((index - 1 + total) % total);
            if (e.key === "ArrowRight")
                onChange((index + 1) % total);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [index, total, onChange, onClose]);
    return (<div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={onClose}>
      <button onClick={onClose} className="absolute right-4 top-4 rounded-full bg-white px-4 py-2 text-sm font-semibold">
        Close
      </button>
      <button onClick={(e) => { e.stopPropagation(); prev(); }} className="absolute left-4 rounded-full bg-white px-4 py-3 font-bold" aria-label="Previous photo">
        ‹
      </button>
      <SafeImage key={hotel.images[index]} src={hotel.images[index]} alt={`Photo ${index + 1} of ${total}`} className="max-h-[85vh] max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()}/>
      <button onClick={(e) => { e.stopPropagation(); next(); }} className="absolute right-4 rounded-full bg-white px-4 py-3 font-bold" aria-label="Next photo">
        ›
      </button>
      <p className="absolute bottom-4 text-sm text-white">{index + 1} / {total}</p>
    </div>);
}
