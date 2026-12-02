import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bookmark } from 'lucide-react';
import { savedJobService } from '../services/savedJobService';
import { getApiErrorMessage } from '../services/api';
import JobCard from '../components/JobCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const SavedJobsPage = () => {
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSaved = async () => {
      try {
        const data = await savedJobService.getSavedJobs();
        setSavedJobs(data.savedJobs || []);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load saved jobs.'));
      } finally {
        setLoading(false);
      }
    };
    loadSaved();
  }, []);

  const handleUnsave = async (jobId) => {
    try {
      await savedJobService.unsaveJob(jobId);
      setSavedJobs((prev) => prev.filter((item) => item.job?._id !== jobId));
      toast.success('Job removed from saved bookmarks.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading saved jobs..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Saved Jobs</h1>
          <p className="mt-1 text-sm text-slate-600">
            Jobs you have bookmarked to review and apply later.
          </p>
        </div>
        <Link to="/jobs" className="btn-secondary">
          Browse More Jobs
        </Link>
      </div>

      <div className="mt-8">
        {savedJobs.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved jobs yet"
            description="Bookmark interesting roles while browsing so you can easily revisit them later."
            action={
              <Link to="/jobs" className="btn-primary">
                Explore Jobs
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedJobs.map((item) => (
              <JobCard
                key={item._id}
                job={item.job}
                showSave
                isSaved
                onToggleSave={() => handleUnsave(item.job._id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SavedJobsPage;
