import { Link } from 'react-router-dom';
import { Bookmark, Briefcase, Building2, Clock, DollarSign, MapPin } from 'lucide-react';
import { formatRelativeDate, formatSalaryRange } from '../utils/formatters';

const JobCard = ({ job, isSaved = false, onToggleSave = null, showSave = false }) => {
  const companyName = job.company?.name || 'Hiring Company';
  const initials = companyName
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  return (
    <div className="card group flex flex-col justify-between transition hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
              {initials || <Building2 className="h-5 w-5" />}
            </div>
            <div>
              <Link
                to={`/jobs/${job._id}`}
                className="text-base font-bold text-slate-900 transition group-hover:text-indigo-600"
              >
                {job.title}
              </Link>
              <p className="text-sm font-medium text-slate-600">{companyName}</p>
            </div>
          </div>

          {showSave && onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(job._id, isSaved)}
              title={isSaved ? 'Remove bookmark' : 'Save job'}
              className={`rounded-lg border p-2 transition ${
                isSaved
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                  : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-600'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-y-2 gap-x-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5 text-slate-400" />
            {job.jobType} • {job.experienceLevel}
          </span>
          <span className="inline-flex items-center gap-1">
            <DollarSign className="h-3.5 w-3.5 text-slate-400" />
            {formatSalaryRange(job.salaryMin, job.salaryMax, job.currency)}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-600">{job.description}</p>

        {Array.isArray(job.skillsRequired) && job.skillsRequired.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {job.skillsRequired.slice(0, 4).map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
            {job.skillsRequired.length > 4 && (
              <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500">
                +{job.skillsRequired.length - 4}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          {formatRelativeDate(job.createdAt)}
        </span>
        <Link
          to={`/jobs/${job._id}`}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          View Details →
        </Link>
      </div>
    </div>
  );
};

export default JobCard;
