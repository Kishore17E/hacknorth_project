import { Link } from 'react-router-dom'
import { EmptyState } from '../components/common/States'

export default function NotFound() {
  return (
    <div className="card">
      <EmptyState title="Page not found" hint="The page you opened doesn't exist." action={<Link to="/" className="btn btn-primary mt-2">Back to dashboard</Link>} />
    </div>
  )
}
