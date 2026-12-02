export const formatSalaryRange = (min, max, currency = 'USD') => {
  if (!min && !max) return 'Competitive / Undisclosed';
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
    maximumFractionDigits: 0
  });
  if (min && max) {
    return `${formatter.format(min)} - ${formatter.format(max)} / yr`;
  }
  if (min) return `From ${formatter.format(min)} / yr`;
  return `Up to ${formatter.format(max)} / yr`;
};

export const formatDate = (dateValue) => {
  if (!dateValue) return 'N/A';
  return new Date(dateValue).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const formatRelativeDate = (dateValue) => {
  if (!dateValue) return '';
  const diffMs = Date.now() - new Date(dateValue).getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;
  return formatDate(dateValue);
};

export const formatFileSize = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};
