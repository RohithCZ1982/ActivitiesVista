import React from 'react'

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  draft:       { label: 'Draft',       cls: 'bg-gray-100 text-gray-700' },
  open:        { label: 'Open',        cls: 'bg-blue-100 text-blue-700' },
  in_progress: { label: 'In Progress', cls: 'bg-yellow-100 text-yellow-700' },
  completed:   { label: 'Completed',   cls: 'bg-green-100 text-green-700' },
  cancelled:   { label: 'Cancelled',   cls: 'bg-red-100 text-red-700' },
  active:      { label: 'Active',      cls: 'bg-green-100 text-green-700' },
  kids:        { label: 'Kids',        cls: 'bg-pink-100 text-pink-700' },
  adults:      { label: 'Adults',      cls: 'bg-indigo-100 text-indigo-700' },
  both:        { label: 'Kids & Adults', cls: 'bg-purple-100 text-purple-700' },
}

export default function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || { label: status, cls: 'bg-gray-100 text-gray-700' }
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>
}
