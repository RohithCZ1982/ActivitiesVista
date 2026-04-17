import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { fmt, fmtDate } from '../../api/client'
import type { Batch } from '../../types'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import SuccessIndicator, { FillRateBar } from '../../components/SuccessIndicator'
import { Plus, Eye, Pencil, Trash } from '../../components/Icons'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const STATUSES = ['all', 'draft', 'open', 'in_progress', 'completed', 'cancelled']

export default function BatchesList() {
  const [batches, setBatches] = useState<Batch[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const { canEdit, isAdmin } = useAuth()

  const handleDelete = async (b: Batch) => {
    if (!confirm(`Permanently delete "${b.batch_name}"? This cannot be undone.`)) return
    try {
      await api.delete(`/batches/${b.id}`)
      toast.success('Batch deleted')
      setBatches(prev => prev.filter(x => x.id !== b.id))
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete')
    }
  }

  useEffect(() => {
    const params: any = {}
    if (statusFilter !== 'all') params.status = statusFilter
    api.get('/batches', { params }).then(r => setBatches(r.data)).finally(() => setLoading(false))
  }, [statusFilter])

  const visible = batches

  return (
    <div>
      <PageHeader
        title="Batches"
        subtitle={`${visible.length} batch${visible.length !== 1 ? 'es' : ''}`}
        actions={canEdit && <Link to="/batches/new" className="btn-primary"><Plus className="w-4 h-4" /> New Batch</Link>}
      />

      {/* Status Filter */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {STATUSES.map(s => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setLoading(true) }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors capitalize ${
              statusFilter === s ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {s === 'in_progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Batch</th>
                  <th className="table-header">Course</th>
                  <th className="table-header">Dates</th>
                  <th className="table-header">Instructor</th>
                  <th className="table-header">Fill Rate</th>
                  {isAdmin && <th className="table-header">Revenue</th>}
                  <th className="table-header">Status</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visible.map(b => (
                  <tr key={b.id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="font-medium text-gray-900">{b.batch_name}</div>
                      {b.batch_code && <div className="text-xs text-gray-400 font-mono">{b.batch_code}</div>}
                    </td>
                    <td className="table-cell">
                      <div>{b.course_name}</div>
                      <StatusBadge status={b.category || ''} />
                    </td>
                    <td className="table-cell text-xs">
                      <div>{fmtDate(b.start_date)}</div>
                      <div className="text-gray-400">→ {fmtDate(b.end_date)}</div>
                    </td>
                    <td className="table-cell">{b.instructor_name || <span className="text-gray-400">—</span>}</td>
                    <td className="table-cell" style={{ minWidth: 140 }}>
                      <FillRateBar value={b.fill_rate || 0} />
                      <div className="text-xs text-gray-400 mt-0.5">{b.enrolled}/{b.max_capacity} students</div>
                    </td>
                    {isAdmin && (
                      <td className="table-cell">
                        <div className="font-medium">{fmt(b.actual_revenue || 0)}</div>
                        <div className="text-xs text-gray-400">of {fmt(b.projected_revenue || 0)}</div>
                      </td>
                    )}
                    <td className="table-cell"><StatusBadge status={b.status} /></td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <Link to={`/batches/${b.id}`} className="btn btn-secondary btn-sm"><Eye className="w-3 h-3" /></Link>
                        {canEdit && <Link to={`/batches/${b.id}/edit`} className="btn btn-secondary btn-sm"><Pencil className="w-3 h-3" /></Link>}
                        {isAdmin && ['open','in_progress','draft'].includes(b.status) && (
                          <button onClick={() => handleDelete(b)} className="btn btn-danger btn-sm" title="Delete batch">
                            <Trash className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr><td colSpan={8} className="py-12 text-center text-gray-400">No batches found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
