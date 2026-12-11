import { useState } from "react";
import HotelManagement from "./HotelManagement";
import RoomTypeManagement from "./RoomTypeManagement";
import RoomManagement from "./RoomManagement";
import RatePlanManagement from "./RatePlanManagement";
import DiscountManagement from "./DiscountManagement";
import DiscountRoomTypes from "./DiscountRoomTypes";

const sections = [
  { id: "hotels", label: "Hotel", Page: HotelManagement },
  { id: "roomTypes", label: "Room types", Page: RoomTypeManagement },
  { id: "rooms", label: "Rooms", Page: RoomManagement },
  { id: "ratePlans", label: "Rate plans", Page: RatePlanManagement },
  { id: "discounts", label: "Discounts", Page: DiscountManagement },
  { id: "discountRoomTypes", label: "Discount room types", Page: DiscountRoomTypes },
];

// The six management pages from the database diagram.
export default function HotelSetup() {
  const [section, setSection] = useState("hotels");
  const { Page } = sections.find((s) => s.id === section);

  return (
    <div>
      <nav aria-label="Hotel setup sections" className="-mx-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-1 rounded-xl bg-stone-100 p-1 sm:w-auto sm:flex-wrap">
          {sections.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSection(s.id)}
                aria-current={section === s.id ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold ${
                  section === s.id
                    ? "bg-white text-jungle shadow-sm"
                    : "text-stone-600 hover:text-jungle"
                }`}
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6 min-w-0">
        <Page />
      </div>
    </div>
  );
}
