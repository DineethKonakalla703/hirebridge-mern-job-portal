import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ExternalLink, FileText, Mail, MapPin, User, X } from 'lucide-react';
import { applicationService } from '../services/applicationService';
import { jobService } from '../services/jobService';
import { candidateService } from '../services/candidateService';
import { getApiErrorMessage } from '../services/api';
import { APPLICATION_STATUSES } from '../utils/constants';
import { formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';

const ManageApplicantsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [jobFilter, setJobFilter] = useState(searchParams.get('jobId') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  useEffect(() => {
    const loadJobs = async () => {
      try {
        const data = await jobService.getRecruiterJobs();
        setJobs(data.jobs || []);
      } catch {
        // Ignore non-blocking
      }
    };
    loadJobs();
  }, []);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await applicationService.getRecruiterApplications({
        jobId: jobFilter,
        status: statusFilter,
        page,
        limit: 10
      });
      setApplications(data.applications || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load applicants.'));
    } finally {
      setLoading(false);
    }
  }, [jobFilter, statusFilter, page]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleStatusChange = async (applicationId, nextStatus) => {
    try {
      await applicationService.updateStatus(applicationId, nextStatus);
      setApplications((prev) =>
        prev.map((app) => (app._id === applicationId ? { ...app, status: nextStatus } : app))
      );
      toast.success(`Candidate marked as ${nextStatus}.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleViewResume = async (candidateId) => {
    try {
      await candidateService.openResumeBlob(candidateId);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to open candidate resume.'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Manage Applicants</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review candidate profiles, inspect PDF resumes, and update hiring stages.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={jobFilter}
            onChange={(e) => {
              const val = e.target.value;
              setJobFilter(val);
              setPage(1);
              setSearchParams(val ? { jobId: val } : {});
            }}
            className="input-field w-full sm:w-56"
          >
            <option value="">All Posted Jobs</option>
            {jobs.map((job) => (
              <option key={job._id} value={job._id}>
                {job.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-full sm:w-44"
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <LoadingSpinner label="Loading applicants..." />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No applicants found"
            description="No candidate applications match your current filter selection."
          />
        ) : (
          <>
            <div className="space-y-4">
              {applications.map((app) => {
                const profile = app.candidateProfile;
                return (
                  <div key={app._id} className="card">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-lg font-bold text-slate-900">
                            {app.candidate?.name || 'Candidate'}
                          </h3>
                          <StatusBadge status={app.status} />
                        </div>
                        <p className="mt-0.5 text-sm font-medium text-indigo-600">
                          Applied for: {app.job?.title || 'Job'}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5" />
                            {app.candidate?.email}
                          </span>
                          {profile?.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {profile.location}
                            </span>
                          )}
                          <span>Applied {formatDate(app.createdAt)}</span>
                        </div>

                        {profile?.skills?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {profile.skills.slice(0, 6).map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedCandidate(app)}
                          className="btn-secondary px-3 py-2 text-xs"
                        >
                          <User className="h-4 w-4" />
                          View Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => handleViewResume(app.candidate?._id)}
                          className="btn-secondary px-3 py-2 text-xs"
                        >
                          <FileText className="h-4 w-4" />
                          View Resume
                        </button>

                        <select
                          aria-label="Update application status"
                          value={app.status}
                          onChange={(e) => handleStatusChange(app._id, e.target.value)}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 focus:outline-none"
                        >
                          {APPLICATION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {app.coverLetter && (
                      <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600">
                        <strong className="text-slate-700">Cover Note:</strong> {app.coverLetter}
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

      {/* Candidate Profile Drawer/Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {selectedCandidate.candidate?.name}
                </h2>
                <p className="text-sm text-indigo-600">
                  {selectedCandidate.candidateProfile?.headline || 'Candidate Profile'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-slate-700">
              <div className="grid gap-2 sm:grid-cols-2">
                <p>
                  <strong>Email:</strong> {selectedCandidate.candidate?.email}
                </p>
                <p>
                  <strong>Phone:</strong> {selectedCandidate.candidateProfile?.phone || 'N/A'}
                </p>
                <p>
                  <strong>Location:</strong> {selectedCandidate.candidateProfile?.location || 'N/A'}
                </p>
                <p>
                  <strong>Experience:</strong>{' '}
                  {selectedCandidate.candidateProfile?.experienceYears ?? 0} years
                </p>
              </div>

              {selectedCandidate.candidateProfile?.bio && (
                <div>
                  <h4 className="font-semibold text-slate-900">About</h4>
                  <p className="mt-1 text-slate-600">{selectedCandidate.candidateProfile.bio}</p>
                </div>
              )}

              {selectedCandidate.candidateProfile?.skills?.length > 0 && (
                <div>
                  <h4 className="font-semibold text-slate-900">Skills</h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedCandidate.candidateProfile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedCandidate.candidateProfile?.education?.length > 0 && (
                <div>
                  <h4 className="font-semibold text-slate-900">Education</h4>
                  <div className="mt-2 space-y-2">
                    {selectedCandidate.candidateProfile.education.map((edu, i) => (
                      <div key={i} className="rounded-lg border border-slate-200 p-2.5 text-xs">
                        <p className="font-semibold text-slate-900">
                          {edu.degree} {edu.fieldOfStudy ? `in ${edu.fieldOfStudy}` : ''}
                        </p>
                        <p className="text-slate-500">
                          {edu.institution} ({edu.startYear || '?'} - {edu.endYear || 'Present'})
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                {selectedCandidate.candidateProfile?.githubUrl && (
                  <a
                    href={selectedCandidate.candidateProfile.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    GitHub <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {selectedCandidate.candidateProfile?.linkedinUrl && (
                  <a
                    href={selectedCandidate.candidateProfile.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleViewResume(selectedCandidate.candidate?._id)}
                  className="btn-primary px-3.5 py-1.5 text-xs"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Open PDF Resume
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageApplicantsPage;
