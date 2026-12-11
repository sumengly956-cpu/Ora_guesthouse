import { hotel } from "../data/hotel";
import { USE_MOCK } from "../config";
import { resetMockDb } from "../services/mockDb";
import { AUTH_KEY } from "../utils/authStorage";
export default function Footer() {
  const resetDemo = () => {
    if (!window.confirm("Reset all demo data (bookings, rooms, accounts)?")) return;
    resetMockDb();
    localStorage.removeItem(AUTH_KEY);
    window.location.href = "/";
  };

    return (<footer className="bg-jungle text-stone-200">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-6 px-4 py-10 text-sm">
        <div>
          <p className="font-display text-lg font-bold text-white">{hotel.name}</p>
          <p className="mt-1 text-stone-300">{hotel.address}</p>
        </div>
        <div className="space-y-1">
          <p>{hotel.phone}</p>
          <p>{hotel.email}</p>
        </div>
        <p className="w-full text-xs text-stone-400">© {new Date().getFullYear()} {hotel.name}. All rights reserved.</p>
        {USE_MOCK && (
          <button onClick={resetDemo} className="text-xs text-stone-400 underline hover:text-white">
            Reset demo data
          </button>
        )}
      </div>
    </footer>);
}
