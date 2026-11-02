import React from 'react';
import { TaskStatus, TaskPriority, ReviewStatus } from '../../types';

interface StatusBadgeProps {
  type: 'status' | 'priority' | 'review';
  value: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ type, value }) => {
  // Task Status Styles
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'assigned':
        return { label: 'Assigned', bg: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'accepted':
        return { label: 'Accepted', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'in_progress':
        return { label: 'In Progress', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'submitted':
        return { label: 'Submitted', bg: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'completed':
        return { label: 'Completed', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'overdue':
        return { label: 'Overdue', bg: 'bg-red-50 text-red-700 border-red-200' };
      case 'cancelled':
        return { label: 'Cancelled', bg: 'bg-gray-50 text-gray-700 border-gray-200' };
      default:
        return { label: status, bg: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  // Priority Styles
  const getPriorityConfig = (priority: string) => {
    switch (priority) {
      case 'critical':
        return { label: 'Critical', bg: 'bg-red-100 text-red-800 border-red-300 font-semibold' };
      case 'high':
        return { label: 'High', bg: 'bg-orange-50 text-orange-700 border-orange-200' };
      case 'medium':
        return { label: 'Medium', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'low':
        return { label: 'Low', bg: 'bg-slate-100 text-slate-700 border-slate-200' };
      default:
        return { label: priority, bg: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  // Review Status Styles
  const getReviewConfig = (review: string) => {
    switch (review) {
      case 'draft':
        return { label: 'Local Draft', bg: 'bg-slate-100 text-slate-600 border-slate-200' };
      case 'submitted':
        return { label: 'Awaiting Review', bg: 'bg-blue-50 text-blue-700 border-blue-300 font-medium' };
      case 'under_review':
        return { label: 'Under Review', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'approved':
        return { label: 'Approved', bg: 'bg-emerald-50 text-emerald-700 border-emerald-300 font-medium' };
      case 'rejected':
        return { label: 'Needs Corrections', bg: 'bg-rose-50 text-rose-700 border-rose-300 font-medium' };
      default:
        return { label: review, bg: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  let config = { label: value, bg: 'bg-slate-50 text-slate-700 border-slate-200' };
  if (type === 'status') config = getStatusConfig(value);
  if (type === 'priority') config = getPriorityConfig(value);
  if (type === 'review') config = getReviewConfig(value);

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border ${config.bg} capitalize tracking-wide`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70"></span>
      {config.label}
    </span>
  );
};
