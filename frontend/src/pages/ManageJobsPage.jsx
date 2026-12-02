import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Briefcase, Edit3, Plus, Power, Trash2, Users } from 'lucide-react';
import { jobService } from '../services/jobService';
import { getApiErrorMessage } from '../services/api';
import { formatDate, formatSalaryRange } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const ManageJobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadJobs = async () => {
    try {
      const data = await jobService.getRecruiterJobs();
      setJobs(data.jobs || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load your job postings.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleToggleStatus = async (job) => {
    try {
      const data = await jobService.toggleJobStatus(job._id, !job.isActive);
      setJobs((prev) =>
        prev.map((item) => (item._id === job._id ? { ...item, isActive: data.job.isActive } : item))
      );
      toast.success(`Job ${data.job.isActive ? 'activated' : 'deactivated'}.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm('Delete this job posting and all its applications?')) return;
    try {
      await jobService.deleteJob(jobId);
      setJobs((prev) => prev.filter((item) => item._id !== jobId));
      toast.success('Job listing deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading your job postings..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Manage Job Listings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Edit listings, activate or pause hiring, and review applicants.
          </p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Post New Job
        </Link>
      </div>

      <div className="mt-6">
        {jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No job postings created yet"
            description="Publish your first opening to start receiving applications from candidates."
            action={
              <Link to="/recruiter/jobs/new" className="btn-primary">
                Create Job Posting
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <div
                key={job._id}
                className="card flex flex-col justify-between gap-4 lg:flex-row lg:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/jobs/${job._id}`}
                      className="text-lg font-bold text-slate-900 hover:text-indigo-600"
                    >
                      {job.title}
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        job.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {job.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {job.location} • {job.jobType} • {job.experienceLevel} •{' '}
                    {formatSalaryRange(job.salaryMin, job.salaryMax, job.currency)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Posted on {formatDate(job.createdAt)} • {job.applicantCount || 0} Applicant(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/recruiter/applicants?jobId=${job._id}`}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Users className="h-4 w-4" />
                    Applicants ({job.applicantCount || 0})
                  </Link>
                  <Link
                    to={`/recruiter/jobs/${job._id}/edit`}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Edit3 className="h-4 w-4" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(job)}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Power className="h-4 w-4" />
                    {job.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(job._id)}
                    className="btn-secondary px-3 py-2 text-xs text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageJobsPage;
