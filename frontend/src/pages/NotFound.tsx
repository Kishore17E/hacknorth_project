import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-28 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-3xl font-semibold">This page doesn’t exist</h1>
      <p className="mt-2 text-muted">The link may be broken or the page may have moved.</p>
      <div className="mt-6 flex gap-2">
        <Link to="/" className="btn btn-primary">Go home</Link>
        <Link to="/track" className="btn btn-ghost">Track a petition</Link>
      </div>
    </div>
  )
}
