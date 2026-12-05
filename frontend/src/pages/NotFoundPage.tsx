import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="eyebrow">Page not found</p>
      <h1 className="mt-2 text-3xl font-bold text-white">That page does not exist.</h1>
      <p className="mt-3 text-muted">Check the address, or go back to the offer checker.</p>
      <Link to="/check" className="btn-primary mt-8">Check an Offer</Link>
    </div>
  );
}
