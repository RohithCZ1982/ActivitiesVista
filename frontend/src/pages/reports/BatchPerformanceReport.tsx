import React, { useEffect, useState } from 'react'
import api, { fmt, fmtDate, exportCSV } from '../../api/client'
import type { BatchPerformance } from '../../types'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import SuccessIndicator, { FillRateBar } from '../../components/SuccessIndicator'
import { Download, Printer } from '../../components/Icons'
import { useAuth } from '../../context/AuthContext'

export default function BatchPerformanceReport() {
  const { isAdmin } = useAuth()
  const [data, setData] = useState<BatchPerformance[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ from: '', to: '', status: '', course_type_id: '' })
  const [courseTypes, setCourseTypes] = useState<{ id: number; name: string }[]>([])

  const load = () => {
    setLoading(true)
    const params: any = { ...filters }
    Object.keys(params).forEach(k => !params[k] && delete params[k])
    api.get('/reports/batch-performance', { params }).then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => {
    api.get('/course-types').then(r => setCourseTypes(r.data))
    load()
  }, [])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters(f => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <PageHeader
        title="Batch Performance Report"
        back="/reports"
        actions={
          <div className="flex gap-2 no-print">
            <button onClick={() => exportCSV(data.map(d => ({ ...d, success_status: d.success_status })), 'batch-performance.csv')} className="btn-secondary btn-sm">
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
          <label className="label">Status</label>
          <select className="select" value={filters.status} onChange={set('status')}>
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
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
        <button onClick={() => { setFilters({ from: '', to: '', status: '', course_type_id: '' }); }} className="btn-secondary">Clear</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Batch</th>
                  <th className="table-header">Course</th>
                  <th className="table-header">Dates</th>
                  <th className="table-header">Capacity</th>
                  <th className="table-header">Fill Rate</th>
                  {isAdmin && <th className="table-header">Revenue</th>}
                  {isAdmin && <th className="table-header">Rev Achievement</th>}
                  {isAdmin && <th className="table-header">Variance</th>}
                  <th className="table-header">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.map(b => (
                  <tr key={b.id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="font-medium">{b.batch_name}</div>
                      <div className="text-xs text-gray-400 font-mono">{b.batch_code}</div>
                    </td>
                    <td className="table-cell">{b.course_name}</td>
                    <td className="table-cell text-xs">
                      {fmtDate(b.start_date)}<br />
                      <span className="text-gray-400">→ {fmtDate(b.end_date)}</span>
                    </td>
                    <td className="table-cell">{b.enrolled}/{b.max_capacity}</td>
                    <td className="table-cell" style={{ minWidth: 130 }}>
                      <FillRateBar value={b.fill_rate} />
                    </td>
                    {isAdmin && (
                      <td className="table-cell">
                        <div className="font-medium">{fmt(b.actual_revenue)}</div>
                        <div className="text-xs text-gray-400">of {fmt(b.projected_revenue)}</div>
                      </td>
                    )}
                    {isAdmin && (
                      <td className="table-cell">
                        <div className={`font-medium ${b.revenue_achievement >= 70 ? 'text-green-600' : b.revenue_achievement >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                          {b.revenue_achievement.toFixed(1)}%
                        </div>
                      </td>
                    )}
                    {isAdmin && (
                      <td className="table-cell">
                        <span className={b.variance_amount >= 0 ? 'text-green-600' : 'text-red-600'}>
                          {b.variance_amount >= 0 ? '+' : ''}{fmt(b.variance_amount)}
                        </span>
                        <div className="text-xs text-gray-400">{b.variance_pct >= 0 ? '+' : ''}{b.variance_pct}%</div>
                      </td>
                    )}
                    <td className="table-cell"><SuccessIndicator status={b.success_status} /></td>
                  </tr>
                ))}
                {data.length === 0 && (
                  <tr><td colSpan={9} className="py-12 text-center text-gray-400">No batches match the selected filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
