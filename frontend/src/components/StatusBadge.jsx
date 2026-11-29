import {
  INQUIRY_STATUS_LABELS,
  LISTING_STATUS_LABELS,
} from '../constants/enums.js';

const LISTING_STYLES = {
  active: 'bg-green-dark text-cream',
  pending: 'bg-yellow text-ink',
  rejected: 'bg-orange text-ink',
};

const INQUIRY_STYLES = {
  new: 'bg-pink text-ink',
  contacted: 'bg-yellow text-ink',
  closed: 'bg-cream-2 text-ink',
};

const USER_STYLES = {
  active: 'bg-green-dark text-cream',
  inactive: 'bg-orange text-ink',
};

const USER_LABELS = {
  active: 'Active',
  inactive: 'Inactive',
};

export default function StatusBadge({ type = 'listing', status }) {
  const isInquiry = type === 'inquiry';
  const isUser = type === 'user';
  const styles = isInquiry
    ? INQUIRY_STYLES
    : isUser
      ? USER_STYLES
      : LISTING_STYLES;
  const labels = isInquiry
    ? INQUIRY_STATUS_LABELS
    : isUser
      ? USER_LABELS
      : LISTING_STATUS_LABELS;

  const badgeStyle = styles[status] || 'bg-cream-2 text-ink';
  const label = labels[status] || status;

  return (
    <span
      className={`inline-block rounded-pill border-2 border-ink px-3 py-0.5 font-mono text-label uppercase ${badgeStyle}`}
    >
      {label}
    </span>
  );
}
