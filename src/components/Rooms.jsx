import { useEffect, useState } from "react";
import { getRooms } from "../services/roomService";
import { diffNights, formatDate } from "../utils/dates";
import BookingModal from "./BookingModal";
import SafeImage from "./SafeImage";

const getStatusBadge = (room) => {
  if (room.dateAvailable === false) {
    return {
      label: "Booked for dates",
      className:
        "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    };
  }

  if (room.status === "MAINTENANCE") {
    return {
      label: "Maintenance",
      className:
        "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
    };
  }

  if (room.status === "CLEANING") {
    return {
      label: "Dates available · Cleaning",
      className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
    };
  }

  if (room.status === "OCCUPIED") {
    return {
      label: "Dates available · Occupied now",
      className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
    };
  }

  return {
    label: "Available for dates",
    className:
      "bg-green-100 text-green-800 dark:bg-emerald-950 dark:text-emerald-300",
  };
};

export default function Rooms({ search }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [version, setVersion] = useState(0);

  const nights = diffNights(search.checkIn, search.checkOut);

  useEffect(() => {
    let cancelled = false;

    getRooms(search)
      .then((data) => {
        if (!cancelled) {
          setRooms(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            "We could not load the rooms. Refresh the page and try again."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [search, version]);

  return (
    <section
      id="rooms"
      className="scroll-mt-20 bg-white py-14 dark:bg-stone-950"
    >
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="font-display text-2xl font-bold text-jungle md:text-3xl dark:text-emerald-300">
          Rooms and availability
        </h2>

        <p className="mt-2 text-stone-600 dark:text-stone-300">
          {formatDate(search.checkIn)} to {formatDate(search.checkOut)} ·{" "}
          {nights} {nights === 1 ? "night" : "nights"} · {search.adults}{" "}
          {search.adults === 1 ? "adult" : "adults"}
          {search.children > 0 &&
            `, ${search.children} ${
              search.children === 1 ? "child" : "children"
            }`}
        </p>

        {loading && (
          <p className="mt-8 text-stone-600 dark:text-stone-400">
            Checking available rooms…
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-8 rounded-lg bg-red-50 p-4 text-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            {error}
          </p>
        )}

        {!loading && !error && rooms.length === 0 && (
          <p className="mt-8 text-stone-600 dark:text-stone-400">
            No rooms are available for these dates. Try different dates.
          </p>
        )}

        <div className="mt-8 space-y-5">
          {rooms.map((room) => {
            const badge = getStatusBadge(room);

            return (
              <article
                key={room.id}
                className="grid overflow-hidden rounded-2xl border border-stone-200 bg-white md:grid-cols-[18rem_1fr_auto] dark:border-stone-800 dark:bg-stone-900"
              >
                <SafeImage
                  src={
                    room.imageUrl ??
                    "/assets/photo_6_2026-12-11_11-41-43.jpg"
                  }
                  alt={room.name}
                  loading="lazy"
                  className="h-48 w-full object-cover md:h-full"
                />

                <div className="min-w-0 p-5">
                  <h3 className="font-display text-xl font-bold text-jungle dark:text-emerald-300">
                    {room.name}
                  </h3>

                  <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                    {room.type}
                    {room.capacity ? ` · Sleeps ${room.capacity}` : ""}
                  </p>

                  {room.description && (
                    <p className="mt-3 max-w-prose text-sm text-stone-700 dark:text-stone-300">
                      {room.description}
                    </p>
                  )}

                  <span
                    className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}
                  >
                    {badge.label}
                  </span>

                  <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                    Room readiness: {room.status?.toLowerCase() || "unknown"}
                  </p>
                </div>

                <div className="flex flex-col items-start justify-between gap-4 border-t border-stone-200 p-5 md:items-end md:border-l md:border-t-0 dark:border-stone-800">
                  <div className="md:text-right">
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      ${room.pricePerNight} per night
                    </p>

                    <p className="font-display text-2xl font-bold text-jungle dark:text-emerald-300">
                      ${room.pricePerNight * nights}
                    </p>

                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      total for {nights} {nights === 1 ? "night" : "nights"}
                    </p>
                  </div>

                  <button
                    disabled={!room.available}
                    onClick={() => setSelected(room)}
                    className="w-full rounded-lg bg-saffron px-6 py-2.5 text-sm font-semibold text-jungle hover:brightness-95 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 md:w-auto dark:disabled:bg-stone-800 dark:disabled:text-stone-500"
                  >
                    Reserve
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {selected && (
        <BookingModal
          room={selected}
          search={search}
          nights={nights}
          onClose={() => {
            setSelected(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </section>
  );
}
