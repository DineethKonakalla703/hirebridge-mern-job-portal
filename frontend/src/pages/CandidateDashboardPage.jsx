import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  CheckCircle2,
  FileText,
  Send,
  UserCheck
} from 'lucide-react';
import { candidateService } from '../services/candidateService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

const CandidateDashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await candidateService.getDashboard();
        setData(res);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load dashboard.'));
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) return <LoadingSpinner fullScreen label="Loading candidate dashboard..." />;

  const stats = data?.stats || {};
  const recentApplications = data?.recentApplications || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your job applications, saved roles, and profile readiness.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/candidate/profile" className="btn-secondary">
            Edit Profile & Resume
          </Link>
          <Link to="/jobs" className="btn-primary">
            <Briefcase className="h-4 w-4" />
            Browse Jobs
          </Link>
        </div>
      </div>

      {/* Resume Alert */}
      {!stats.hasResume && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-amber-900">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-sm">
              <strong>Upload your PDF resume</strong> to unlock one-click job applications.
            </p>
          </div>
          <Link to="/candidate/profile" className="btn-primary px-3.5 py-2 text-xs">
            Upload Resume Now
          </Link>
        </div>
      )}

      {/* Stat Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Send className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Applications</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalApplications || 0}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <UserCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Shortlisted</p>
            <p className="text-2xl font-bold text-slate-900">{stats.shortlisted || 0}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Bookmark className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Saved Jobs</p>
            <p className="text-2xl font-bold text-slate-900">{stats.savedJobs || 0}</p>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Profile Completeness</span>
            <span className="font-bold text-indigo-600">{stats.profileCompleteness || 0}%</span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${stats.profileCompleteness || 0}%` }}
            />
          </div>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            {stats.hasResume ? 'PDF Resume uploaded' : 'Resume pending'}
          </p>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="card mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Recent Applications</h2>
          <Link
            to="/candidate/applications"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View All →
          </Link>
        </div>

        {recentApplications.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center">
            <FileText className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700">No applications yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Start exploring open jobs and submit your first application.
            </p>
            <Link to="/jobs" className="btn-primary mt-4">
              Find Jobs
            </Link>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {recentApplications.map((app) => (
              <div
                key={app._id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <Link
                    to={`/jobs/${app.job?._id}`}
                    className="font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {app.job?.title || 'Job Unavailable'}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {app.job?.company?.name || 'Company'} • {app.job?.location || ''} • Applied on{' '}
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

export default CandidateDashboardPage;
