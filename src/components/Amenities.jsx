import { hotel } from "../data/hotel";
export default function Amenities() {
    return (<section id="amenities" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14">
      <h2 className="font-display text-2xl font-bold text-jungle md:text-3xl">Amenities</h2>
      <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {hotel.amenityGroups.map((g) => (<div key={g.title}>
            <h3 className="font-display text-lg font-bold text-moss">{g.title}</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-stone-700">
              {g.items.map((item) => (<li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="text-saffron">✓</span>
                  {item}
                </li>))}
            </ul>
          </div>))}
      </div>

      <div className="mt-12 rounded-2xl bg-white p-6 ring-1 ring-stone-200">
        <h3 className="font-display text-lg font-bold text-jungle">House rules</h3>
        <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-stone-800">Check-in</dt>
            <dd className="text-stone-600">From {hotel.checkInTime}</dd>
          </div>
          <div>
            <dt className="font-semibold text-stone-800">Check-out</dt>
            <dd className="text-stone-600">Until {hotel.checkOutTime}</dd>
          </div>
        </dl>
      </div>
    </section>);
}
