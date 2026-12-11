import { useState } from "react";
import AdminRooms from "../components/admin/AdminRooms";
import AdminBookings from "../components/admin/AdminBookings";
import AdminUsers from "../components/admin/AdminUsers";
import InHouseGuests from "../components/admin/InHouseGuests";
import FrontDesk from "../components/admin/FrontDesk";
import Housekeeping from "../components/admin/Housekeeping";
import PaymentsPanel from "../components/payments/PaymentsPanel";
import HotelSetup from "../components/setup/HotelSetup";
import ReservationManagement from "../components/flow/ReservationManagement";
import GuestManagement from "../components/flow/GuestManagement";
import AccessControl from "../components/flow/AccessControl";
import { useAuth } from "../hooks/useAuth";

export default function Admin() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState("frontdesk");

  const tabs = [
    { id: "frontdesk", label: "Front desk" },
    { id: "housekeeping", label: "Housekeeping" },
    { id: "reservations", label: "Reservations" },
    { id: "guestRecords", label: "Guest records" },
    { id: "bookings", label: "Bookings" },
    { id: "guests", label: "Guests in hotel" },
    { id: "payments", label: "Cash payments" },
    ...(isAdmin
      ? [
          { id: "rooms", label: "Rooms" },
          { id: "setup", label: "Hotel setup" },
          { id: "users", label: "Staff and users" },
          { id: "access", label: "Access control" },
        ]
      : []),
  ];

  const tabClass = (id) =>
    `shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold sm:px-5 ${
      tab === id
        ? "bg-jungle text-white"
        : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100"
    }`;

  return (
    <div className="mx-auto min-w-0 max-w-6xl px-3 py-5 sm:px-4 sm:py-12">
      <h1 className="font-display text-3xl font-bold text-jungle">
        {isAdmin ? "Manage the guesthouse" : "Staff area"}
      </h1>

      <div
        className="mt-4 flex flex-wrap gap-2 sm:mx-0 sm:mt-6 sm:px-1"
        role="tablist"
        aria-label="Management sections"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={tabClass(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4 min-w-0 sm:mt-8">
        {tab === "frontdesk" && <FrontDesk />}
        {tab === "housekeeping" && <Housekeeping />}
        {tab === "reservations" && <ReservationManagement />}
        {tab === "guestRecords" && <GuestManagement />}
        {tab === "bookings" && <AdminBookings />}
        {tab === "guests" && <InHouseGuests />}
        {tab === "payments" && <PaymentsPanel />}
        {tab === "rooms" && isAdmin && <AdminRooms />}
        {tab === "setup" && isAdmin && <HotelSetup />}
        {tab === "users" && isAdmin && <AdminUsers />}
        {tab === "access" && isAdmin && <AccessControl />}
      </div>
    </div>
  );
}
