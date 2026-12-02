import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Briefcase,
  Building2,
  FileText,
  Power,
  Search,
  ShieldCheck,
  Trash2,
  Users
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { getApiErrorMessage } from '../services/api';
import { formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import Pagination from '../components/Pagination';

const AdminDashboardPage = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [statsData, setStatsData] = useState(null);
  const [users, setUsers] = useState([]);
  const [userPagination, setUserPagination] = useState({ page: 1, totalPages: 1 });
  const [userFilters, setUserFilters] = useState({ search: '', role: '', page: 1 });

  const [jobs, setJobs] = useState([]);
  const [jobPagination, setJobPagination] = useState({ page: 1, totalPages: 1 });
  const [jobFilters, setJobFilters] = useState({ search: '', isActive: '', page: 1 });

  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      const data = await adminService.getStats();
      setStatsData(data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load platform stats.'));
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const data = await adminService.getUsers({ ...userFilters, limit: 10 });
      setUsers(data.users || []);
      setUserPagination(data.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load users.'));
    }
  }, [userFilters]);

  const loadJobs = useCallback(async () => {
    try {
      const data = await adminService.getJobs({ ...jobFilters, limit: 10 });
      setJobs(data.jobs || []);
      setJobPagination(data.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load jobs.'));
    }
  }, [jobFilters]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([loadOverview(), loadUsers(), loadJobs()]);
      setLoading(false);
    };
    init();
  }, [loadOverview, loadUsers, loadJobs]);

  const handleToggleUserStatus = async (userItem) => {
    try {
      const data = await adminService.updateUserStatus(userItem._id, !userItem.isActive);
      setUsers((prev) =>
        prev.map((u) => (u._id === userItem._id ? { ...u, isActive: data.user.isActive } : u))
      );
      toast.success(`Account ${data.user.isActive ? 'activated' : 'deactivated'}.`);
      loadOverview();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleToggleJobStatus = async (jobItem) => {
    try {
      const data = await adminService.toggleJobStatus(jobItem._id, !jobItem.isActive);
      setJobs((prev) =>
        prev.map((j) => (j._id === jobItem._id ? { ...j, isActive: data.job.isActive } : j))
      );
      toast.success(`Job ${data.job.isActive ? 'activated' : 'deactivated'}.`);
      loadOverview();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Permanently remove this job listing from the platform?')) return;
    try {
      await adminService.deleteJob(jobId);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
      toast.success('Job listing removed.');
      loadOverview();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading administrator console..." />;

  const stats = statsData?.stats || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Administrator Dashboard
            </h1>
            <p className="text-sm text-slate-600">
              Monitor platform health, manage user accounts, and moderate job postings.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Platform Stats' },
            { id: 'users', label: `Users & Recruiters (${stats.totalUsers || 0})` },
            { id: 'jobs', label: `Job Postings (${stats.totalJobs || 0})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Stats */}
      {activeTab === 'overview' && (
        <div className="mt-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Registered Users</p>
                <p className="text-2xl font-bold text-slate-900">{stats.totalUsers || 0}</p>
                <p className="text-xs text-slate-400">
                  {stats.totalCandidates || 0} candidates • {stats.totalRecruiters || 0} recruiters
                </p>
              </div>
            </div>

            <div className="card flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Companies</p>
                <p className="text-2xl font-bold text-slate-900">{stats.totalCompanies || 0}</p>
              </div>
            </div>

            <div className="card flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Briefcase className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Job Postings</p>
                <p className="text-2xl font-bold text-slate-900">{stats.totalJobs || 0}</p>
                <p className="text-xs text-slate-400">{stats.activeJobs || 0} active</p>
              </div>
            </div>

            <div className="card flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Applications</p>
                <p className="text-2xl font-bold text-slate-900">{stats.totalApplications || 0}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card">
              <h2 className="text-base font-bold text-slate-900">Recently Registered Users</h2>
              <div className="mt-4 divide-y divide-slate-100">
                {(statsData?.recentUsers || []).map((u) => (
                  <div key={u._id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 className="text-base font-bold text-slate-900">Latest Job Postings</h2>
              <div className="mt-4 divide-y divide-slate-100">
                {(statsData?.recentJobs || []).map((j) => (
                  <div key={j._id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{j.title}</p>
                      <p className="text-xs text-slate-500">
                        {j.company?.name || 'Company'} • {formatDate(j.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        j.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {j.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Management Tab */}
      {activeTab === 'users' && (
        <div className="card mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={userFilters.search}
                onChange={(e) =>
                  setUserFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))
                }
                placeholder="Search name or email..."
                className="input-field pl-9"
              />
            </div>

            <select
              value={userFilters.role}
              onChange={(e) =>
                setUserFilters((prev) => ({ ...prev, role: e.target.value, page: 1 }))
              }
              className="input-field w-full sm:w-44"
            >
              <option value="">All Roles</option>
              <option value="candidate">Candidates</option>
              <option value="recruiter">Recruiters</option>
              <option value="admin">Administrators</option>
            </select>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-4">User</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Joined</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="py-3 text-right">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          <Power className="h-3.5 w-3.5" />
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={userPagination.page}
            totalPages={userPagination.totalPages}
            onPageChange={(nextPage) => setUserFilters((prev) => ({ ...prev, page: nextPage }))}
          />
        </div>
      )}

      {/* Jobs Moderation Tab */}
      {activeTab === 'jobs' && (
        <div className="card mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={jobFilters.search}
                onChange={(e) =>
                  setJobFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))
                }
                placeholder="Search job title or location..."
                className="input-field pl-9"
              />
            </div>

            <select
              value={jobFilters.isActive}
              onChange={(e) =>
                setJobFilters((prev) => ({ ...prev, isActive: e.target.value, page: 1 }))
              }
              className="input-field w-full sm:w-44"
            >
              <option value="">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Job & Company</th>
                  <th className="py-3 pr-4">Recruiter</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((j) => (
                  <tr key={j._id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">{j.title}</p>
                      <p className="text-xs text-slate-500">
                        {j.company?.name || 'Company'} • {j.location}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {j.recruiter?.name} ({j.recruiter?.email})
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          j.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {j.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleJobStatus(j)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          <Power className="h-3.5 w-3.5" />
                          {j.isActive ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteJob(j._id)}
                          className="btn-secondary px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={jobPagination.page}
            totalPages={jobPagination.totalPages}
            onPageChange={(nextPage) => setJobFilters((prev) => ({ ...prev, page: nextPage }))}
          />
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
