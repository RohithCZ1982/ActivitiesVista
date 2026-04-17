import React, { useEffect, useState } from 'react'
import api, { fmt, fmtDate, exportCSV } from '../../api/client'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import SuccessIndicator, { FillRateBar } from '../../components/SuccessIndicator'
import { Download, Printer } from '../../components/Icons'

export default function SuccessFailureReport() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ from: '', to: '', category: '', course_type_id: '' })
  const [courseTypes, setCourseTypes] = useState<{ id: number; name: string }[]>([])

  const load = () => {
    setLoading(true)
    const params: any = { ...filters }
    Object.keys(params).forEach(k => !params[k] && delete params[k])
    api.get('/reports/success-failure', { params }).then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => {
    api.get('/course-types').then(r => setCourseTypes(r.data))
    load()
  }, [])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters(f => ({ ...f, [k]: e.target.value }))

  const counts = { success: 0, marginal: 0, failure: 0 }
  data.forEach(d => { counts[d.success_status as keyof typeof counts]++ })

  return (
    <div>
      <PageHeader
        title="Success / Failure Analysis"
        back="/reports"
        actions={
          <div className="flex gap-2 no-print">
            <button onClick={() => exportCSV(data.map(d => ({
              batch_name: d.batch_name, course_name: d.course_name, start_date: d.start_date,
              fill_rate: d.fill_rate, revenue_achievement: d.revenue_achievement,
              actual_revenue: d.actual_revenue, projected_revenue: d.projected_revenue,
              result: d.success_status
            })), 'success-failure-report.csv')} className="btn-secondary btn-sm">
              <Download className="w-4 h-4" /> CSV
            </button>
            <button onClick={() => window.print()} className="btn-secondary btn-sm"><Printer className="w-4 h-4" /> Print</button>
          </div>
        }
      />

      <div className="card p-4 flex gap-4 flex-wrap items-end mb-4 no-print">
        <div>
          <label className="label">From</label>
          <input type="date" className="input" value={filters.from} onChange={set('from')} />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" className="input" value={filters.to} onChange={set('to')} />
        </div>
        <div>
          <label className="label">Age Group</label>
          <select className="select" value={filters.category} onChange={set('category')}>
            <option value="">All</option>
            <option value="kids">Kids</option>
            <option value="adults">Adults</option>
          </select>
        </div>
        <div>
          <label className="label">Course Type</label>
          <select className="select" value={filters.course_type_id} onChange={set('course_type_id')}>
            <option value="">All courses</option>
            {courseTypes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <button onClick={load} className="btn-primary">Apply</button>
        <button onClick={() => setFilters({ from: '', to: '', category: '', course_type_id: '' })} className="btn-secondary">Clear</button>
      </div>

      {/* Summary counts */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4 text-center border-l-4 border-green-500">
          <p className="text-2xl font-bold text-green-700">{counts.success}</p>
          <p className="text-sm text-gray-500">Successful Batches</p>
        </div>
        <div className="card p-4 text-center border-l-4 border-yellow-500">
          <p className="text-2xl font-bold text-yellow-700">{counts.marginal}</p>
          <p className="text-sm text-gray-500">Marginal Batches</p>
        </div>
        <div className="card p-4 text-center border-l-4 border-red-500">
          <p className="text-2xl font-bold text-red-700">{counts.failure}</p>
          <p className="text-sm text-gray-500">Failed Batches</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="space-y-3">
          {data.map(b => (
            <div key={b.id} className={`card p-5 border-l-4 ${b.success_status === 'success' ? 'border-green-500' : b.success_status === 'marginal' ? 'border-yellow-500' : 'border-red-500'}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-semibold text-gray-900">{b.batch_name}</span>
                    <span className="text-sm text-gray-500">{b.course_name}</span>
                    <StatusBadge status={b.category} />
                    <SuccessIndicator status={b.success_status} />
                  </div>
                  <div className="text-xs text-gray-400 mt-1">{fmtDate(b.start_date)} → {fmtDate(b.end_date)}</div>
                </div>
                <div className="text-right text-sm flex-shrink-0">
                  <div className="font-bold text-lg">{fmt(b.actual_revenue)}</div>
                  <div className="text-gray-400">of {fmt(b.projected_revenue)}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <div className="text-xs text-gray-500 mb-1">Fill Rate (threshold: {b.threshold_fill}%)</div>
                  <FillRateBar value={b.fill_rate} threshold={b.threshold_fill} />
                  <div className="text-xs text-gray-500 mt-1">{b.enrolled}/{b.max_capacity} enrolled</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Revenue Achievement (threshold: {b.threshold_revenue}%)</div>
                  <div className="bg-gray-200 rounded-full h-2">
                    <div className={`h-2 rounded-full ${b.revenue_achievement >= b.threshold_revenue ? 'bg-green-500' : b.revenue_achievement >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                      style={{ width: `${Math.min(b.revenue_achievement, 100)}%` }} />
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{b.revenue_achievement.toFixed(1)}%</div>
                </div>
              </div>

              {b.prev_batch && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs text-gray-400 font-medium mb-1">vs Previous Batch: {b.prev_batch.batch_name} ({fmtDate(b.prev_batch.start_date)})</p>
                  <div className="flex gap-4 text-xs">
                    <span>Fill: <strong className={b.fill_rate >= b.prev_batch.fill_rate ? 'text-green-600' : 'text-red-600'}>{b.fill_rate.toFixed(1)}% {b.fill_rate >= b.prev_batch.fill_rate ? '▲' : '▼'} {b.prev_batch.fill_rate.toFixed(1)}%</strong></span>
                    <span>Revenue: <strong className={b.actual_revenue >= b.prev_batch.actual_revenue ? 'text-green-600' : 'text-red-600'}>{fmt(b.actual_revenue)} {b.actual_revenue >= b.prev_batch.actual_revenue ? '▲' : '▼'} {fmt(b.prev_batch.actual_revenue)}</strong></span>
                  </div>
                </div>
              )}
            </div>
          ))}
          {data.length === 0 && (
            <div className="card p-12 text-center text-gray-400">No completed or in-progress batches match the selected filters.</div>
          )}
        </div>
      )}
    </div>
  )
}
