import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  Search,
  ShieldCheck,
  Users
} from 'lucide-react';
import { jobService } from '../services/jobService';
import JobCard from '../components/JobCard';
import LoadingSpinner from '../components/LoadingSpinner';

const LandingPage = () => {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const data = await jobService.getJobs({ limit: 6, sort: 'newest' });
        setFeaturedJobs(data.jobs || []);
        setTotalJobs(data.pagination?.total || 0);
      } catch {
        setFeaturedJobs([]);
      } finally {
        setLoading(false);
      }
    };
    loadFeatured();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('search', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-4 py-1.5 text-xs font-semibold text-indigo-200">
              <Briefcase className="h-3.5 w-3.5" />
              {totalJobs > 0 ? `${totalJobs}+ Active Opportunities Available` : 'Connecting Talent With Opportunity'}
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Find Your Next Career Move With Confidence
            </h1>
            <p className="mt-5 text-base text-indigo-100 sm:text-lg">
              HireBridge connects motivated candidates with forward-thinking companies. Upload your
              resume, apply in one click, and track every application stage transparently.
            </p>

            {/* Quick Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col gap-3 rounded-2xl bg-white p-2.5 shadow-xl sm:flex-row"
            >
              <div className="flex flex-1 items-center gap-2.5 rounded-xl px-3 py-2">
                <Search className="h-5 w-5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Job title, skill, or company..."
                  className="w-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <div className="hidden w-px bg-slate-200 sm:block" />
              <div className="flex flex-1 items-center gap-2.5 rounded-xl px-3 py-2">
                <Building2 className="h-5 w-5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or Remote..."
                  className="w-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary rounded-xl px-6 py-3">
                Search Jobs
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm text-indigo-200">
              <Link to="/jobs?jobType=Internship" className="hover:text-white underline-offset-4 hover:underline">
                Internships
              </Link>
              <span>•</span>
              <Link to="/jobs?jobType=Remote" className="hover:text-white underline-offset-4 hover:underline">
                Remote Roles
              </Link>
              <span>•</span>
              <Link to="/jobs?experienceLevel=Fresher" className="hover:text-white underline-offset-4 hover:underline">
                Fresher Jobs
              </Link>
              <span>•</span>
              <Link to="/register?role=recruiter" className="hover:text-white underline-offset-4 hover:underline">
                Post a Job →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Role Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">For Candidates</h3>
            <p className="mt-2 text-sm text-slate-600">
              Build a rich developer profile, upload a PDF resume securely, bookmark jobs, and track
              real-time status updates from Applied to Selected.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                One-click apply & duplicate protection
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Withdraw pending applications anytime
              </li>
            </ul>
          </div>

          <div className="card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">For Recruiters</h3>
            <p className="mt-2 text-sm text-slate-600">
              Create your company showcase, publish job openings, review applicant resumes privately,
              and streamline shortlisting from one dashboard.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Activate, pause, or edit listings
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Candidate profile & PDF resume viewer
              </li>
            </ul>
          </div>

          <div className="card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Built With Security</h3>
            <p className="mt-2 text-sm text-slate-600">
              Role-based access control, bcrypt password hashing, JWT authentication, and private
              resume access restricted strictly to authorized recruiters.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Admin moderation & user controls
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Strict PDF validation (type & 5 MB max)
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Latest Jobs */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Latest Job Openings</h2>
              <p className="mt-1 text-sm text-slate-600">
                Explore recently published roles from verified companies.
              </p>
            </div>
            <Link to="/jobs" className="btn-secondary">
              Browse All Jobs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading featured opportunities..." />
          ) : featuredJobs.length === 0 ? (
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
              No active jobs posted yet. Register as a recruiter to create the first listing!
            </div>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredJobs.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
