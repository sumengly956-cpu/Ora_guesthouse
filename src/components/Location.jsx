import { hotel } from "../data/hotel";
export default function Location() {
    return (<section id="location" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14">
      <h2 className="font-display text-2xl font-bold text-jungle md:text-3xl">Location</h2>
      <div className="mt-6 grid gap-6 md:grid-cols-[3fr_2fr]">
        <iframe title="Map" src={`https://www.google.com/maps?q=${encodeURIComponent(hotel.mapQuery)}&output=embed`} className="h-80 w-full rounded-2xl border-0" loading="lazy"/>
        <div className="rounded-2xl bg-white p-6 ring-1 ring-stone-200">
          <h3 className="font-display text-lg font-bold text-jungle">What is nearby</h3>
          <ul className="mt-4 divide-y divide-stone-100 text-sm">
            {hotel.attractions.map((a) => (<li key={a.name} className="flex justify-between gap-4 py-2">
                <span className="text-stone-800">{a.name}</span>
                <span className="text-stone-500">{a.distance}</span>
              </li>))}
          </ul>
        </div>
      </div>
    </section>);
}
