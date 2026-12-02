import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Plus,
  Users
} from 'lucide-react';
import { jobService } from '../services/jobService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

const RecruiterDashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await jobService.getRecruiterStats();
        setData(res);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load recruiter dashboard.'));
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) return <LoadingSpinner fullScreen label="Loading recruiter dashboard..." />;

  const stats = data?.stats || {};
  const recentApplications = data?.recentApplications || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Recruiter Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome, {user?.name}
            {data?.companyName ? ` • ${data.companyName}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/recruiter/company" className="btn-secondary">
            Company Profile
          </Link>
          <Link to="/recruiter/jobs/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            Post New Job
          </Link>
        </div>
      </div>

      {!data?.hasCompanyProfile && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-amber-900">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-sm">
              <strong>Complete your company profile</strong> before posting job listings.
            </p>
          </div>
          <Link to="/recruiter/company" className="btn-primary px-3.5 py-2 text-xs">
            Setup Company Profile
          </Link>
        </div>
      )}

      {/* Stat Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Briefcase className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Posted Jobs</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalJobs || 0}</p>
            <p className="text-xs text-slate-400">{stats.activeJobs || 0} active</p>
          </div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Applicants</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalApplications || 0}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Shortlisted</p>
            <p className="text-2xl font-bold text-slate-900">{stats.shortlistedCount || 0}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Selected</p>
            <p className="text-2xl font-bold text-slate-900">{stats.selectedCount || 0}</p>
          </div>
        </div>
      </div>

      {/* Recent Applicants */}
      <div className="card mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Recent Applications Received</h2>
          <Link
            to="/recruiter/applicants"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Manage All Applicants →
          </Link>
        </div>

        {recentApplications.length === 0 ? (
          <p className="mt-6 text-center text-sm text-slate-500">
            No applications received yet. Post an active job to attract candidates!
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {recentApplications.map((app) => (
              <div
                key={app._id}
                className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-slate-900">{app.candidate?.name || 'Candidate'}</p>
                  <p className="text-xs text-slate-500">
                    Applied for <span className="font-medium">{app.job?.title}</span> •{' '}
                    {formatDate(app.createdAt)}
                  </p>
                </div>
                <StatusBadge status={app.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecruiterDashboardPage;
