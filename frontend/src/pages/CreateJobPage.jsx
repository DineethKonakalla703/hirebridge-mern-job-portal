import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Briefcase, Save } from 'lucide-react';
import { jobService } from '../services/jobService';
import { getApiErrorMessage } from '../services/api';
import { EXPERIENCE_LEVELS, JOB_TYPES } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';

const CreateJobPage = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    location: '',
    jobType: 'Full-Time',
    experienceLevel: 'Fresher',
    salaryMin: '',
    salaryMax: '',
    currency: 'USD',
    openings: 1,
    applicationDeadline: '',
    skillsRequired: '',
    responsibilities: '',
    requirements: '',
    description: ''
  });

  useEffect(() => {
    if (!isEditing) return;
    const loadJob = async () => {
      try {
        const data = await jobService.getJobById(id);
        const j = data.job;
        setForm({
          title: j.title || '',
          location: j.location || '',
          jobType: j.jobType || 'Full-Time',
          experienceLevel: j.experienceLevel || 'Fresher',
          salaryMin: j.salaryMin || '',
          salaryMax: j.salaryMax || '',
          currency: j.currency || 'USD',
          openings: j.openings || 1,
          applicationDeadline: j.applicationDeadline
            ? new Date(j.applicationDeadline).toISOString().split('T')[0]
            : '',
          skillsRequired: (j.skillsRequired || []).join(', '),
          responsibilities: (j.responsibilities || []).join('\n'),
          requirements: (j.requirements || []).join('\n'),
          description: j.description || ''
        });
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load job for editing.'));
      } finally {
        setLoading(false);
      }
    };
    loadJob();
  }, [id, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.description.trim().length < 20) {
      toast.error('Job description must be at least 20 characters.');
      return;
    }
    const payload = {
      ...form,
      salaryMin: Number(form.salaryMin) || 0,
      salaryMax: Number(form.salaryMax) || 0,
      openings: Number(form.openings) || 1
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        await jobService.updateJob(id, payload);
        toast.success('Job listing updated!');
      } else {
        await jobService.createJob(payload);
        toast.success('Job posted successfully!');
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save job posting.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading job details..." />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Briefcase className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isEditing ? 'Edit Job Posting' : 'Create New Job Posting'}
          </h1>
          <p className="text-sm text-slate-600">
            Provide clear role requirements, compensation, and skills to attract qualified candidates.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Job Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Junior MERN Stack Developer"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Location *</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Remote / Austin, TX"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Job Type *</label>
            <select
              value={form.jobType}
              onChange={(e) => setForm({ ...form, jobType: e.target.value })}
              className="input-field"
            >
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Experience Level *
            </label>
            <select
              value={form.experienceLevel}
              onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
              className="input-field"
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Minimum Salary (Annual USD)
            </label>
            <input
              type="number"
              min="0"
              value={form.salaryMin}
              onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
              placeholder="60000"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Maximum Salary (Annual USD)
            </label>
            <input
              type="number"
              min="0"
              value={form.salaryMax}
              onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
              placeholder="90000"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Openings</label>
            <input
              type="number"
              min="1"
              max="500"
              value={form.openings}
              onChange={(e) => setForm({ ...form, openings: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Application Deadline
            </label>
            <input
              type="date"
              value={form.applicationDeadline}
              onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Required Skills (comma-separated)
          </label>
          <input
            type="text"
            value={form.skillsRequired}
            onChange={(e) => setForm({ ...form, skillsRequired: e.target.value })}
            placeholder="React.js, Node.js, Express.js, MongoDB, Tailwind CSS"
            className="input-field"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Job Description *
          </label>
          <textarea
            rows={5}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the role, tech stack, team environment, and expectations..."
            className="input-field"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Key Responsibilities (one per line)
            </label>
            <textarea
              rows={4}
              value={form.responsibilities}
              onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
              placeholder="Build reusable React components&#10;Design RESTful APIs with Express"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Requirements (one per line)
            </label>
            <textarea
              rows={4}
              value={form.requirements}
              onChange={(e) => setForm({ ...form, requirements: e.target.value })}
              placeholder="BS in Computer Science or equivalent&#10;Strong JavaScript ES6+ fundamentals"
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/recruiter/jobs')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            <Save className="h-4 w-4" />
            {submitting ? 'Saving...' : isEditing ? 'Update Job' : 'Publish Job'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateJobPage;
