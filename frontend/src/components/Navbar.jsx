import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Briefcase, LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const renderRoleLinks = () => {
    if (!isAuthenticated) return null;

    if (user.role === 'candidate') {
      return (
        <>
          <NavLink to="/candidate/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            Dashboard
          </NavLink>
          <NavLink to="/candidate/applications" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            My Applications
          </NavLink>
          <NavLink to="/candidate/saved-jobs" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            Saved Jobs
          </NavLink>
          <NavLink to="/candidate/profile" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            Profile
          </NavLink>
        </>
      );
    }

    if (user.role === 'recruiter') {
      return (
        <>
          <NavLink to="/recruiter/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            Dashboard
          </NavLink>
          <NavLink to="/recruiter/jobs/new" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            Post Job
          </NavLink>
          <NavLink to="/recruiter/jobs" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            Manage Jobs
          </NavLink>
          <NavLink to="/recruiter/applicants" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            Applicants
          </NavLink>
          <NavLink to="/recruiter/company" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            Company
          </NavLink>
        </>
      );
    }

    if (user.role === 'admin') {
      return (
        <NavLink to="/admin/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
          Admin Panel
        </NavLink>
      );
    }

    return null;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Briefcase className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            Hire<span className="text-indigo-600">Bridge</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/jobs" className={navLinkClass}>
            Browse Jobs
          </NavLink>
          {renderRoleLinks()}
        </nav>

        {/* Desktop Auth Controls */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                <User className="h-4 w-4 text-indigo-600" />
                <span className="text-xs font-semibold text-slate-700">{user.name}</span>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                  {user.role}
                </span>
              </div>
              <button type="button" onClick={handleLogout} className="btn-secondary px-3 py-2 text-xs">
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary px-4 py-2">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            <NavLink to="/jobs" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Browse Jobs
            </NavLink>
            {renderRoleLinks()}
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                  <p className="text-xs uppercase text-indigo-600">{user.role}</p>
                </div>
                <button type="button" onClick={handleLogout} className="btn-secondary px-3 py-2 text-xs">
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  className="btn-secondary w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn-primary w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
