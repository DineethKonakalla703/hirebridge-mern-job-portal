import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FileText, Trash2 } from 'lucide-react';
import { applicationService } from '../services/applicationService';
import { getApiErrorMessage } from '../services/api';
import { APPLICATION_STATUSES } from '../utils/constants';
import { formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';

const WITHDRAWABLE = ['Applied', 'Under Review'];

const MyApplicationsPage = () => {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await applicationService.getMyApplications({
        status: statusFilter,
        page,
        limit: 8
      });
      setApplications(data.applications || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleWithdraw = async (applicationId) => {
    if (!window.confirm('Are you sure you want to withdraw this application?')) return;
    try {
      await applicationService.withdrawApplication(applicationId);
      toast.success('Application withdrawn.');
      loadApplications();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">My Applications</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track status updates and withdraw pending applications where permitted.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field w-full sm:w-52"
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6">
        {loading ? (
          <LoadingSpinner label="Loading application history..." />
        ) : applications.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No applications found"
            description="You haven't applied to any matching jobs yet."
            action={
              <Link to="/jobs" className="btn-primary">
                Browse Open Jobs
              </Link>
            }
          />
        ) : (
          <>
            <div className="space-y-4">
              {applications.map((app) => {
                const canWithdraw = WITHDRAWABLE.includes(app.status);
                return (
                  <div key={app._id} className="card">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <Link
                            to={`/jobs/${app.job?._id}`}
                            className="text-lg font-bold text-slate-900 hover:text-indigo-600"
                          >
                            {app.job?.title || 'Job Removed'}
                          </Link>
                          <StatusBadge status={app.status} />
                        </div>
                        <p className="mt-1 text-sm text-slate-600">
                          {app.job?.company?.name || 'Company'} • {app.job?.location || ''} •{' '}
                          {app.job?.jobType || ''}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Applied on {formatDate(app.createdAt)} • Resume:{' '}
                          {app.resumeSnapshot?.originalName || 'Attached PDF'}
                        </p>
                      </div>

                      <div>
                        {canWithdraw ? (
                          <button
                            type="button"
                            onClick={() => handleWithdraw(app._id)}
                            className="btn-secondary px-3 py-2 text-xs text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                            Withdraw
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Withdrawal locked ({app.status})
                          </span>
                        )}
                      </div>
                    </div>

                    {app.statusHistory?.length > 0 && (
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Status Timeline
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {app.statusHistory.map((item, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600"
                            >
                              <span className="font-semibold text-slate-800">{item.status}</span> •{' '}
                              {formatDate(item.changedAt)}
                              {item.note ? ` — ${item.note}` : ''}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default MyApplicationsPage;
