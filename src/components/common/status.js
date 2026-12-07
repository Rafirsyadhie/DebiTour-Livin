import { CircleCheck, CircleMinus, CircleX, TriangleAlert } from 'lucide-react';
import { STATUS } from '../../engine/constants.js';

// Status is never conveyed by color alone: every status has an icon shape and a label.
export const STATUS_META = {
  [STATUS.PASS]: {
    label: 'PASS',
    long: 'Pass',
    icon: CircleCheck,
    text: 'text-pass-ink',
    bg: 'bg-pass-bg',
    border: 'border-pass-line',
    fill: 'bg-pass',
    color: '#16A34A',
  },
  [STATUS.WARNING]: {
    label: 'WARNING',
    long: 'Warning',
    icon: TriangleAlert,
    text: 'text-warn-ink',
    bg: 'bg-warn-bg',
    border: 'border-warn-line',
    fill: 'bg-warn',
    color: '#EAB308',
  },
  [STATUS.ISSUE]: {
    label: 'ISSUE',
    long: 'Issue',
    icon: CircleX,
    text: 'text-issue-ink',
    bg: 'bg-issue-bg',
    border: 'border-issue-line',
    fill: 'bg-issue',
    color: '#DC2626',
  },
  [STATUS.NA]: {
    label: 'N/A',
    long: 'Not applicable',
    icon: CircleMinus,
    text: 'text-na-ink',
    bg: 'bg-na-bg',
    border: 'border-line',
    fill: 'bg-na',
    color: '#94A3B8',
  },
};

export const statusMeta = (status) => STATUS_META[status] || STATUS_META[STATUS.NA];
