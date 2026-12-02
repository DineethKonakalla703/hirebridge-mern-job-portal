import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Eye,
  FileText,
  GraduationCap,
  Plus,
  Save,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { candidateService } from '../services/candidateService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { formatDate, formatFileSize } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';

const EMPTY_EDUCATION = {
  institution: '',
  degree: '',
  fieldOfStudy: '',
  startYear: '',
  endYear: '',
  grade: ''
};

const CandidateProfilePage = () => {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    headline: '',
    phone: '',
    location: '',
    bio: '',
    experienceYears: 0,
    skills: [],
    education: [],
    portfolioUrl: '',
    linkedinUrl: '',
    githubUrl: ''
  });
  const [resume, setResume] = useState(null);
  const [skillInput, setSkillInput] = useState('');
  const [newEdu, setNewEdu] = useState(EMPTY_EDUCATION);
  const [completeness, setCompleteness] = useState(0);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await candidateService.getProfile();
        const p = data.profile;
        setForm({
          name: p.user?.name || user?.name || '',
          headline: p.headline || '',
          phone: p.phone || '',
          location: p.location || '',
          bio: p.bio || '',
          experienceYears: p.experienceYears || 0,
          skills: p.skills || [],
          education: p.education || [],
          portfolioUrl: p.portfolioUrl || '',
          linkedinUrl: p.linkedinUrl || '',
          githubUrl: p.githubUrl || ''
        });
        setResume(p.resume?.filename ? p.resume : null);
        setCompleteness(data.completeness || 0);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load profile.'));
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [user]);

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (form.skills.includes(trimmed)) {
      toast.error('Skill already added.');
      return;
    }
    setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove)
    }));
  };

  const handleAddEducation = () => {
    if (!newEdu.institution.trim() || !newEdu.degree.trim()) {
      toast.error('Institution and degree are required.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        {
          institution: newEdu.institution.trim(),
          degree: newEdu.degree.trim(),
          fieldOfStudy: newEdu.fieldOfStudy.trim(),
          startYear: newEdu.startYear ? Number(newEdu.startYear) : undefined,
          endYear: newEdu.endYear ? Number(newEdu.endYear) : undefined,
          grade: newEdu.grade.trim()
        }
      ]
    }));
    setNewEdu(EMPTY_EDUCATION);
  };

  const handleRemoveEducation = (index) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.filter((_, idx) => idx !== index)
    }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const data = await candidateService.updateProfile(form);
      setCompleteness(data.completeness || 0);
      await refreshUser();
      toast.success('Profile saved successfully!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Only PDF files are accepted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Resume file size must be 5 MB or less.');
      return;
    }
    setUploading(true);
    try {
      const data = await candidateService.uploadResume(file);
      setResume(data.resume);
      toast.success('PDF resume uploaded!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Resume upload failed.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteResume = async () => {
    try {
      await candidateService.deleteResume();
      setResume(null);
      toast.success('Resume removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handlePreviewResume = async () => {
    try {
      await candidateService.openResumeBlob(user._id);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to open resume.'));
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading your profile..." />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Candidate Profile</h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your skills, education, and PDF resume updated for recruiters.
          </p>
        </div>
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
          Profile Completeness: {completeness}%
        </div>
      </div>

      {/* Resume Upload Card */}
      <div className="card mt-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Resume (PDF Only, Max 5 MB)</h2>
              {resume ? (
                <p className="mt-0.5 text-xs text-slate-600">
                  Uploaded: <span className="font-semibold">{resume.originalName}</span> (
                  {formatFileSize(resume.size)}) • {formatDate(resume.uploadedAt)}
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-slate-500">
                  No resume uploaded yet. A PDF resume is required to apply for jobs.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {resume && (
              <>
                <button type="button" onClick={handlePreviewResume} className="btn-secondary px-3 py-2 text-xs">
                  <Eye className="h-4 w-4" />
                  View PDF
                </button>
                <button
                  type="button"
                  onClick={handleDeleteResume}
                  className="btn-secondary px-3 py-2 text-xs text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </>
            )}
            <label className="btn-primary cursor-pointer px-3.5 py-2 text-xs">
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading...' : resume ? 'Replace PDF' : 'Upload PDF'}
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleResumeUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="mt-6 space-y-6">
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Personal & Professional Details</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Professional Headline
              </label>
              <input
                type="text"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                placeholder="e.g. MERN Stack Developer | CS Graduate"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Bengaluru / Remote"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 555-0199"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Years of Experience
              </label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">GitHub URL</label>
              <input
                type="url"
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                placeholder="https://github.com/username"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">LinkedIn URL</label>
              <input
                type="url"
                value={form.linkedinUrl}
                onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/username"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Portfolio URL</label>
              <input
                type="url"
                value={form.portfolioUrl}
                onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                placeholder="https://yourportfolio.dev"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">About / Bio</label>
            <textarea
              rows={4}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Summarize your technical stack, projects, and career interests..."
              className="input-field"
            />
          </div>
        </div>

        {/* Skills Management */}
        <div className="card">
          <h2 className="text-lg font-bold text-slate-900">Skills</h2>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="Add a skill (e.g. React.js, Node.js, MongoDB)"
              className="input-field"
            />
            <button type="button" onClick={handleAddSkill} className="btn-secondary shrink-0">
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {form.skills.length === 0 ? (
              <p className="text-xs text-slate-500">No skills added yet.</p>
            ) : (
              form.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="rounded-full p-0.5 hover:bg-indigo-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Education Management */}
        <div className="card">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Education</h2>
          </div>

          {form.education.length > 0 && (
            <div className="mt-4 space-y-3">
              {form.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {edu.degree} {edu.fieldOfStudy ? `in ${edu.fieldOfStudy}` : ''}
                    </p>
                    <p className="text-xs text-slate-600">
                      {edu.institution} • {edu.startYear || '?'} – {edu.endYear || 'Present'}
                      {edu.grade ? ` • Grade: ${edu.grade}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveEducation(idx)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-3">
            <input
              type="text"
              value={newEdu.institution}
              onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })}
              placeholder="University / College *"
              className="input-field"
            />
            <input
              type="text"
              value={newEdu.degree}
              onChange={(e) => setNewEdu({ ...newEdu, degree: e.target.value })}
              placeholder="Degree (e.g. B.Tech / B.Sc) *"
              className="input-field"
            />
            <input
              type="text"
              value={newEdu.fieldOfStudy}
              onChange={(e) => setNewEdu({ ...newEdu, fieldOfStudy: e.target.value })}
              placeholder="Field (e.g. Computer Science)"
              className="input-field"
            />
            <input
              type="number"
              value={newEdu.startYear}
              onChange={(e) => setNewEdu({ ...newEdu, startYear: e.target.value })}
              placeholder="Start Year (e.g. 2022)"
              className="input-field"
            />
            <input
              type="number"
              value={newEdu.endYear}
              onChange={(e) => setNewEdu({ ...newEdu, endYear: e.target.value })}
              placeholder="End Year (e.g. 2026)"
              className="input-field"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={newEdu.grade}
                onChange={(e) => setNewEdu({ ...newEdu, grade: e.target.value })}
                placeholder="GPA / %"
                className="input-field"
              />
              <button type="button" onClick={handleAddEducation} className="btn-secondary shrink-0">
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary px-6">
            <Save className="h-4 w-4" />
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CandidateProfilePage;
