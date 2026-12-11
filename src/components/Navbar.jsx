import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { hotel } from "../data/hotel";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

const links = [
  { label: "Overview", hash: "overview" },
  { label: "Gallery", hash: "gallery" },
  { label: "Location", hash: "location" },
  { label: "Rooms", hash: "rooms" },
  { label: "Amenities", hash: "amenities" },
];

export default function Navbar() {
  const { user, isAdmin, canManage, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const signOut = () => {
    setMenuOpen(false);
    logout();
    navigate("/");
  };

  const closeMenu = () => setMenuOpen(false);

  const linkClass =
    "block rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-jungle dark:text-stone-200 dark:hover:bg-stone-800 dark:hover:text-white";

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur dark:border-stone-800 dark:bg-stone-950/95">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 py-2">
        <Link
          to="/"
          onClick={closeMenu}
          className="min-w-0 truncate font-display text-lg font-bold text-jungle sm:text-xl dark:text-emerald-300"
        >
          {hotel.name}
        </Link>

        <nav className="hidden items-center gap-4 text-sm font-medium text-stone-600 xl:flex dark:text-stone-300">
          {links.map((l) => (
            <Link
              key={l.hash}
              to={`/#${l.hash}`}
              className="whitespace-nowrap hover:text-jungle focus-visible:underline dark:hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 text-sm font-medium xl:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="whitespace-nowrap rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            {isDark ? "Light mode" : "Dark mode"}
          </button>

          {user ? (
            <>
              <Link
                to="/my-bookings"
                className="whitespace-nowrap text-stone-700 hover:text-jungle dark:text-stone-200 dark:hover:text-white"
              >
                My bookings
              </Link>
              {canManage && (
                <Link
                  to="/admin"
                  className="whitespace-nowrap text-stone-700 hover:text-jungle dark:text-stone-200 dark:hover:text-white"
                >
                  {isAdmin ? "Admin" : "Staff area"}
                </Link>
              )}
              <Link
                to="/profile"
                className="hidden max-w-32 truncate text-stone-500 hover:text-jungle lg:inline dark:text-stone-400 dark:hover:text-white"
              >
                {user.name}
              </Link>
              <button
                onClick={signOut}
                className="whitespace-nowrap rounded-full border border-stone-300 px-4 py-1.5 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-stone-700 hover:text-jungle dark:text-stone-200 dark:hover:text-white"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="whitespace-nowrap rounded-full bg-saffron px-5 py-2 font-semibold text-jungle hover:brightness-95"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 xl:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            {isDark ? "Light" : "Dark"}
          </button>

          <button
            type="button"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="mr-2 text-lg leading-none" aria-hidden="true">
              {menuOpen ? "×" : "☰"}
            </span>
            Menu
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-stone-200 bg-white px-4 py-3 xl:hidden dark:border-stone-800 dark:bg-stone-950"
        >
          <div className="mx-auto grid max-w-6xl gap-1">
            {location.pathname === "/" &&
              links.map((l) => (
                <Link
                  key={l.hash}
                  to={`/#${l.hash}`}
                  onClick={closeMenu}
                  className={linkClass}
                >
                  {l.label}
                </Link>
              ))}

            {user ? (
              <>
                <Link
                  to="/my-bookings"
                  onClick={closeMenu}
                  className={linkClass}
                >
                  My bookings
                </Link>
                {canManage && (
                  <Link to="/admin" onClick={closeMenu} className={linkClass}>
                    {isAdmin ? "Admin dashboard" : "Staff area"}
                  </Link>
                )}
                <Link to="/profile" onClick={closeMenu} className={linkClass}>
                  My profile · {user.name}
                </Link>
                <button onClick={signOut} className={`${linkClass} text-left`}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={closeMenu} className={linkClass}>
                  Log in
                </Link>
                <Link to="/register" onClick={closeMenu} className={linkClass}>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
