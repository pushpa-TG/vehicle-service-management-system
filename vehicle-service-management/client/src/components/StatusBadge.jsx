import React from 'react';

export default function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();

  let badgeClass = 'badge-pending';
  if (normalized === 'approved') badgeClass = 'badge-approved';
  else if (normalized === 'assigned') badgeClass = 'badge-assigned';
  else if (normalized === 'in progress') badgeClass = 'badge-inprogress';
  else if (
    normalized === 'completed' ||
    normalized === 'paid' ||
    normalized === 'success' ||
    normalized === 'available'
  ) {
    badgeClass = 'badge-completed';
  } else if (
    normalized === 'cancelled' ||
    normalized === 'unpaid' ||
    normalized === 'busy' ||
    normalized === 'failed'
  ) {
    badgeClass = 'badge-cancelled';
  }

  return <span className={`badge ${badgeClass}`}>{status}</span>;
}
