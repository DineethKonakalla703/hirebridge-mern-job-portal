import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Filter, MapPin, RotateCcw, Search } from 'lucide-react';
import { jobService } from '../services/jobService';
import { savedJobService } from '../services/savedJobService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { EXPERIENCE_LEVELS, JOB_TYPES } from '../utils/constants';
import JobCard from '../components/JobCard';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const JobsPage = () => {
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    location: searchParams.get('location') || '',
    jobType: searchParams.get('jobType') || '',
    experienceLevel: searchParams.get('experienceLevel') || '',
    minSalary: searchParams.get('minSalary') || '',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1
  });

  const debouncedSearch = useDebounce(filters.search, 350);
  const debouncedLocation = useDebounce(filters.location, 350);

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = {
        search: debouncedSearch,
        location: debouncedLocation,
        jobType: filters.jobType,
        experienceLevel: filters.experienceLevel,
        minSalary: filters.minSalary,
        sort: filters.sort,
        page: filters.page,
        limit: 9
      };
      const data = await jobService.getJobs(queryParams);
      setJobs(data.jobs || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load job listings.'));
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    debouncedLocation,
    filters.jobType,
    filters.experienceLevel,
    filters.minSalary,
    filters.sort,
    filters.page
  ]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (debouncedSearch) nextParams.set('search', debouncedSearch);
    if (debouncedLocation) nextParams.set('location', debouncedLocation);
    if (filters.jobType) nextParams.set('jobType', filters.jobType);
    if (filters.experienceLevel) nextParams.set('experienceLevel', filters.experienceLevel);
    if (filters.minSalary) nextParams.set('minSalary', filters.minSalary);
    if (filters.sort && filters.sort !== 'newest') nextParams.set('sort', filters.sort);
    if (filters.page > 1) nextParams.set('page', String(filters.page));
    setSearchParams(nextParams, { replace: true });
  }, [
    debouncedSearch,
    debouncedLocation,
    filters.jobType,
    filters.experienceLevel,
    filters.minSalary,
    filters.sort,
    filters.page,
    setSearchParams
  ]);

  useEffect(() => {
    const loadSaved = async () => {
      if (!isAuthenticated || user?.role !== 'candidate') return;
      try {
        const data = await savedJobService.getSavedJobs();
        setSavedIds(new Set((data.savedJobs || []).map((item) => item.job._id)));
      } catch {
        // Non-blocking
      }
    };
    loadSaved();
  }, [isAuthenticated, user]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1
    }));
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      location: '',
      jobType: '',
      experienceLevel: '',
      minSalary: '',
      sort: 'newest',
      page: 1
    });
  };

  const handleToggleSave = async (jobId, currentlySaved) => {
    try {
      if (currentlySaved) {
        await savedJobService.unsaveJob(jobId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(jobId);
          return next;
        });
        toast.success('Removed from saved jobs.');
      } else {
        await savedJobService.saveJob(jobId);
        setSavedIds((prev) => new Set(prev).add(jobId));
        toast.success('Job saved to bookmarks!');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Explore Job Openings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search by title, skill, or company and filter by location, experience, and salary.
          </p>
        </div>
        <p className="text-sm font-medium text-slate-500">
          Showing <span className="font-bold text-slate-900">{pagination.total}</span> active jobs
        </p>
      </div>

      {/* Filter Bar */}
      <div className="card mt-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Search Title, Skill, or Company
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="e.g. MERN, React, TechNova"
                className="input-field pl-9"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Location</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.location}
                onChange={(e) => handleFilterChange('location', e.target.value)}
                placeholder="Remote, Austin..."
                className="input-field pl-9"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Job Type</label>
            <select
              value={filters.jobType}
              onChange={(e) => handleFilterChange('jobType', e.target.value)}
              className="input-field"
            >
              <option value="">All Types</option>
              {JOB_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Experience</label>
            <select
              value={filters.experienceLevel}
              onChange={(e) => handleFilterChange('experienceLevel', e.target.value)}
              className="input-field"
            >
              <option value="">All Levels</option>
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Min Salary ($)</label>
            <input
              type="number"
              min="0"
              step="5000"
              value={filters.minSalary}
              onChange={(e) => handleFilterChange('minSalary', e.target.value)}
              placeholder="e.g. 50000"
              className="input-field"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            <span>Sort by:</span>
            <select
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="salary_high">Highest Salary</option>
              <option value="salary_low">Lowest Salary</option>
            </select>
          </div>

          <button type="button" onClick={resetFilters} className="btn-secondary px-3 py-1.5 text-xs">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Searching jobs..." />
        ) : jobs.length === 0 ? (
          <EmptyState
            title="No matching jobs found"
            description="Try clearing a few filters or searching with broader keywords."
            action={
              <button type="button" onClick={resetFilters} className="btn-primary">
                Clear All Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <JobCard
                  key={job._id}
                  job={job}
                  showSave={isAuthenticated && user?.role === 'candidate'}
                  isSaved={savedIds.has(job._id)}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default JobsPage;
