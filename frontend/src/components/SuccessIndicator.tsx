import React from 'react'
import type { SuccessStatus } from '../types'

const CONFIG = {
  success: { label: 'Success', cls: 'bg-green-100 text-green-800 border-green-200', dot: 'bg-green-500' },
  marginal: { label: 'Marginal', cls: 'bg-yellow-100 text-yellow-800 border-yellow-200', dot: 'bg-yellow-500' },
  failure: { label: 'Failure', cls: 'bg-red-100 text-red-800 border-red-200', dot: 'bg-red-500' },
}

export default function SuccessIndicator({ status }: { status: SuccessStatus }) {
  const cfg = CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

export function FillRateBar({ value, threshold = 70 }: { value: number; threshold?: number }) {
  const color = value >= threshold ? 'bg-green-500' : value >= 50 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-200 rounded-full h-2 min-w-[80px]">
        <div className={`h-2 rounded-full ${color} transition-all`} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
      <span className="text-xs font-medium w-10 text-right">{value.toFixed(1)}%</span>
    </div>
  )
}
