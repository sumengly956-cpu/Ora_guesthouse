import { hotel } from "../data/hotel";
export default function Overview() {
    return (<section id="overview" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14">
      <div className="grid gap-10 md:grid-cols-[3fr_2fr]">
        <div>
          <h2 className="font-display text-2xl font-bold text-jungle md:text-3xl">About {hotel.name}</h2>
          <div className="mt-4 max-w-prose space-y-4 leading-relaxed text-stone-700">
            {hotel.description.map((p) => (<p key={p}>{p}</p>))}
          </div>
          <p className="mt-6 text-sm text-stone-600">{hotel.address}</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
          <h3 className="font-display text-lg font-bold text-jungle">Most popular facilities</h3>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-stone-700">
            {hotel.popularFacilities.map((f) => (<li key={f.label} className="flex items-center gap-2">
                <span aria-hidden="true">{f.icon}</span>
                {f.label}
              </li>))}
          </ul>
        </div>
      </div>
    </section>);
}
