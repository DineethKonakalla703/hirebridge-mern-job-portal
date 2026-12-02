import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

const NotFoundPage = () => {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-extrabold text-indigo-600">404</p>
      <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The page you are looking for might have been moved, deleted, or does not exist.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">
          <Home className="h-4 w-4" />
          Go Home
        </Link>
        <Link to="/jobs" className="btn-secondary">
          Browse Jobs
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
