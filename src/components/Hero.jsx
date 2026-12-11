import { hotel } from "../data/hotel";
import SafeImage from "./SafeImage";
export default function Hero({ onOpenGallery }) {
    const [main, ...rest] = hotel.images;
    return (<section id="top" className="mx-auto max-w-6xl px-4 pt-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-jungle md:text-5xl">{hotel.name}</h1>
          <p className="mt-1 text-stone-600">{hotel.city}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-jungle px-3 py-2 font-display text-lg font-bold text-white">
            {hotel.rating.toFixed(1)}
          </span>
          <span className="text-sm leading-tight text-stone-700">
            <strong className="block">{hotel.ratingLabel}</strong>
            {hotel.reviews} {hotel.reviews === 1 ? "review" : "reviews"}
          </span>
        </div>
      </div>

      <div className="relative grid h-64 gap-2 overflow-hidden rounded-2xl md:h-[26rem] md:grid-cols-4 md:grid-rows-2">
        <button onClick={() => onOpenGallery(0)} className="md:col-span-2 md:row-span-2" aria-label="Open photo 1">
          <SafeImage src={main} alt={`${hotel.name} main photo`} className="h-full w-full object-cover"/>
        </button>
        {rest.slice(0, 4).map((src, i) => (<button key={src} onClick={() => onOpenGallery(i + 1)} className="hidden md:block" aria-label={`Open photo ${i + 2}`}>
            <SafeImage src={src} alt="" className="h-full w-full object-cover"/>
          </button>))}
        <button onClick={() => onOpenGallery(0)} className="absolute bottom-10 right-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-jungle shadow">
          View all {hotel.images.length} photos
        </button>
      </div>
    </section>);
}
