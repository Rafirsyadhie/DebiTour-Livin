import { Ban, BadgeCheck, Clock3, PenLine } from 'lucide-react';
import { REVIEW_LABEL, REVIEW_STATUS } from '../../utils/review.js';

// Like the engine status, a review status always has an icon and a label, never color alone.
export const REVIEW_META = {
  [REVIEW_STATUS.PENDING]: { icon: Clock3, tone: 'border-line bg-na-bg text-na-ink' },
  [REVIEW_STATUS.APPROVED]: { icon: BadgeCheck, tone: 'border-pass-line bg-pass-bg text-pass-ink' },
  [REVIEW_STATUS.NEEDS_REVISION]: { icon: PenLine, tone: 'border-warn-line bg-warn-bg text-warn-ink' },
  [REVIEW_STATUS.REJECTED]: { icon: Ban, tone: 'border-issue-line bg-issue-bg text-issue-ink' },
};

export function ReviewBadge({ status, size = 'md', className = '' }) {
  const meta = REVIEW_META[status] || REVIEW_META[REVIEW_STATUS.PENDING];
  const Icon = meta.icon;
  const dims = size === 'sm' ? 'h-6 gap-1 px-1.5 text-[11px]' : 'h-7 gap-1.5 px-2 text-xs';
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border font-semibold ${meta.tone} ${dims} ${className}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {REVIEW_LABEL[status] || REVIEW_LABEL[REVIEW_STATUS.PENDING]}
    </span>
  );
}
