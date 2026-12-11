import { Link } from "react-router-dom";
export default function NotFound() {
    return (<div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold text-jungle">Page not found</h1>
      <p className="mt-3 text-stone-600">That address does not exist.</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-jungle px-6 py-2.5 text-sm font-semibold text-white">
        Back to home
      </Link>
    </div>);
}
