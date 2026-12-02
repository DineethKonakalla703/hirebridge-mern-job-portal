import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Globe,
  MapPin,
  Users
} from 'lucide-react';
import { jobService } from '../services/jobService';
import { applicationService } from '../services/applicationService';
import { savedJobService } from '../services/savedJobService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { formatDate, formatSalaryRange } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

const JobDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [job, setJob] = useState(null);
  const [applicantCount, setApplicantCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [existingApp, setExistingApp] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const loadJobData = async () => {
      setLoading(true);
      try {
        const data = await jobService.getJobById(id);
        setJob(data.job);
        setApplicantCount(data.applicantCount || 0);

        if (isAuthenticated && user?.role === 'candidate') {
          const [savedData, appsData] = await Promise.all([
            savedJobService.getSavedJobs(),
            applicationService.getMyApplications({ limit: 50 })
          ]);
          const savedMatch = (savedData.savedJobs || []).some((item) => item.job?._id === id);
          const appMatch = (appsData.applications || []).find((item) => item.job?._id === id);
          setIsSaved(savedMatch);
          setExistingApp(appMatch || null);
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Could not load job details.'));
      } finally {
        setLoading(false);
      }
    };
    loadJobData();
  }, [id, isAuthenticated, user]);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      if (isSaved) {
        await savedJobService.unsaveJob(job._id);
        setIsSaved(false);
        toast.success('Job removed from bookmarks.');
      } else {
        await savedJobService.saveJob(job._id);
        setIsSaved(true);
        toast.success('Job bookmarked!');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setApplying(true);
    try {
      const data = await applicationService.apply(job._id, coverLetter);
      setExistingApp(data.application);
      setApplicantCount((prev) => prev + 1);
      toast.success('Application submitted successfully!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to submit application.'));
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading job details..." />;

  if (!job) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Job Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This job posting may have been removed by the recruiter or administrator.
        </p>
        <Link to="/jobs" className="btn-primary mt-6">
          Browse Available Jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Job Listings
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Main Job Info */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                {!job.isActive && (
                  <span className="mb-2 inline-block rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
                    Closed / Inactive Listing
                  </span>
                )}
                <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{job.title}</h1>
                <p className="mt-1 text-base font-semibold text-indigo-600">
                  {job.company?.name || 'Hiring Company'}
                </p>
              </div>

              {user?.role === 'candidate' && (
                <button type="button" onClick={handleToggleSave} className="btn-secondary">
                  <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-indigo-600 text-indigo-600' : ''}`} />
                  {isSaved ? 'Saved' : 'Save Job'}
                </button>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                <MapPin className="h-4 w-4 text-slate-500" />
                {job.location}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                <Briefcase className="h-4 w-4 text-slate-500" />
                {job.jobType} • {job.experienceLevel}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                <DollarSign className="h-4 w-4 text-slate-500" />
                {formatSalaryRange(job.salaryMin, job.salaryMax, job.currency)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                <Users className="h-4 w-4 text-slate-500" />
                {job.openings} Opening{job.openings > 1 ? 's' : ''} • {applicantCount} Applicant
                {applicantCount === 1 ? '' : 's'}
              </span>
            </div>

            {job.applicationDeadline && (
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="h-4 w-4" />
                Apply before {formatDate(job.applicationDeadline)}
              </p>
            )}

            <hr className="my-6 border-slate-200" />

            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Job Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {job.description}
                </p>
              </div>

              {job.responsibilities?.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Key Responsibilities</h2>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                    {job.responsibilities.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {job.requirements?.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Requirements</h2>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                    {job.requirements.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {job.skillsRequired?.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Required Skills</h2>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {job.skillsRequired.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar: Apply + Company Info */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg font-bold text-slate-900">Apply for this Position</h2>

            {!isAuthenticated ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-slate-600">
                  Sign in with a candidate account to submit your resume and track your application.
                </p>
                <Link to="/login" className="btn-primary w-full">
                  Sign In to Apply
                </Link>
                <Link to="/register" className="btn-secondary w-full">
                  Create Candidate Account
                </Link>
              </div>
            ) : user.role !== 'candidate' ? (
              <p className="mt-3 text-sm text-slate-600">
                Logged in as <span className="font-semibold uppercase">{user.role}</span>. Switch to
                a candidate account to apply for jobs.
              </p>
            ) : existingApp ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm font-bold">Already Applied</span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-emerald-700">
                  <span>Current status:</span>
                  <StatusBadge status={existingApp.status} />
                </div>
                <Link
                  to="/candidate/applications"
                  className="mt-3 inline-block text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Track in My Applications →
                </Link>
              </div>
            ) : !job.isActive ? (
              <p className="mt-3 text-sm text-rose-600">
                This job is currently closed and not accepting new applications.
              </p>
            ) : (
              <form onSubmit={handleApply} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Cover Note (Optional)
                  </label>
                  <textarea
                    rows={4}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Briefly highlight why you're a strong match for this role..."
                    className="input-field"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Your uploaded PDF resume from your{' '}
                  <Link to="/candidate/profile" className="font-semibold text-indigo-600 underline">
                    Candidate Profile
                  </Link>{' '}
                  will be attached automatically.
                </p>
                <button type="submit" disabled={applying} className="btn-primary w-full">
                  {applying ? 'Submitting Application...' : 'Submit Application'}
                </button>
              </form>
            )}
          </div>

          {job.company && (
            <div className="card">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{job.company.name}</h3>
                  <p className="text-xs text-slate-500">
                    {job.company.industry} • {job.company.size} employees
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-600">{job.company.description}</p>
              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {job.company.location}
                </p>
                {job.company.website && (
                  <a
                    href={job.company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-indigo-600 hover:underline"
                  >
                    <Globe className="h-4 w-4" />
                    {job.company.website}
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobDetailsPage;
