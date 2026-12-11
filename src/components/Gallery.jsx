import { hotel } from "../data/hotel";
import SafeImage from "./SafeImage";
export default function Gallery({ onOpen }) {
    return (<section id="gallery" className="scroll-mt-20 bg-white py-14">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="font-display text-2xl font-bold text-jungle md:text-3xl">Gallery</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {hotel.images.map((src, i) => (<button key={src} onClick={() => onOpen(i)} className="aspect-[4/3] overflow-hidden rounded-xl" aria-label={`Open photo ${i + 1}`}>
              <SafeImage src={src} alt="" loading="lazy" className="h-full w-full object-cover"/>
            </button>))}
        </div>
      </div>
    </section>);
}
