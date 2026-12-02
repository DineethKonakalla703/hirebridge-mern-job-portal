import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-indigo-600" />
          <span className="font-semibold text-slate-800">HireBridge</span>
          <span>— MERN Stack Online Job Portal</span>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/jobs" className="hover:text-indigo-600">
            Browse Jobs
          </Link>
          <Link to="/register" className="hover:text-indigo-600">
            For Candidates
          </Link>
          <Link to="/register?role=recruiter" className="hover:text-indigo-600">
            For Recruiters
          </Link>
        </div>
        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} HireBridge. Built with MongoDB, Express, React & Node.js.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
