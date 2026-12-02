import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, Save } from 'lucide-react';
import { companyService } from '../services/companyService';
import { getApiErrorMessage } from '../services/api';
import { COMPANY_SIZES } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';

const CompanyProfilePage = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    industry: '',
    location: '',
    website: '',
    size: '11-50',
    foundedYear: '',
    description: ''
  });

  useEffect(() => {
    const loadCompany = async () => {
      try {
        const data = await companyService.getMyCompany();
        if (data.company) {
          setForm({
            name: data.company.name || '',
            industry: data.company.industry || '',
            location: data.company.location || '',
            website: data.company.website || '',
            size: data.company.size || '11-50',
            foundedYear: data.company.foundedYear || '',
            description: data.company.description || ''
          });
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load company profile.'));
      } finally {
        setLoading(false);
      }
    };
    loadCompany();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.description.trim().length < 10) {
      toast.error('Description must be at least 10 characters.');
      return;
    }
    setSaving(true);
    try {
      await companyService.saveMyCompany(form);
      toast.success('Company profile saved successfully!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading company profile..." />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Building2 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Profile</h1>
          <p className="text-sm text-slate-600">
            Displayed alongside all jobs posted from your recruiter account.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Company Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. TechNova Solutions"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Industry *</label>
            <input
              type="text"
              required
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              placeholder="e.g. Software & Cloud"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Headquarters / Location *
            </label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Austin, TX"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Company Size</label>
            <select
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
              className="input-field"
            >
              {COMPANY_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s} employees
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Website URL</label>
            <input
              type="url"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://technova.example.com"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Founded Year</label>
            <input
              type="number"
              min="1850"
              max="2030"
              value={form.foundedYear}
              onChange={(e) => setForm({ ...form, foundedYear: e.target.value })}
              placeholder="2019"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Company Description *
          </label>
          <textarea
            rows={5}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe your company's mission, products, and engineering culture..."
            className="input-field"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Company Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CompanyProfilePage;
