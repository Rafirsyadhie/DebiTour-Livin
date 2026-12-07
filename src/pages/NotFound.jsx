import { Link } from 'react-router';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/common/ui.jsx';

export default function NotFound() {
  return (
    <div className="rounded-xl border border-line bg-surface">
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        icon={Compass}
        title="This page does not exist"
        description="The address may be mistyped, or the check you are looking for was deleted."
        action={
          <Link to="/" className="inline-flex h-11 items-center rounded-lg bg-navy-800 px-4 text-sm font-semibold text-white hover:bg-navy-700">
            Back to dashboard
          </Link>
        }
      />
    </div>
  );
}
