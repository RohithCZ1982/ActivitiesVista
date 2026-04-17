import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api, { fmt, fmtDate } from '../../api/client'
import type { Batch, Registration } from '../../types'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import SuccessIndicator, { FillRateBar } from '../../components/SuccessIndicator'
import { Pencil, Plus } from '../../components/Icons'
import { useAuth } from '../../context/AuthContext'

export default function BatchDetail() {
  const { id } = useParams()
  const [batch, setBatch] = useState<Batch | null>(null)
  const [regs, setRegs] = useState<Registration[]>([])
  const [loading, setLoading] = useState(true)
  const { canEdit } = useAuth()

  useEffect(() => {
    Promise.all([
      api.get(`/batches/${id}`),
      api.get(`/batches/${id}/registrations`)
    ]).then(([b, r]) => { setBatch(b.data); setRegs(r.data) }).finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
  if (!batch) return <div className="text-center py-20 text-gray-500">Batch not found</div>

  const fillRate = batch.fill_rate || 0
  const revAchievement = batch.revenue_achievement || 0
  const successStatus = batch.status === 'draft' ? null :
    (fillRate >= 70 && revAchievement >= 70) ? 'success' :
    (fillRate < 50 && revAchievement < 50) ? 'failure' : 'marginal'

  const timeSlots: string[] = JSON.parse(batch.time_slots || '[]')

  return (
    <div>
      <PageHeader
        title={batch.batch_name}
        subtitle={batch.course_name}
        back="/batches"
        actions={canEdit && <Link to={`/batches/${id}/edit`} className="btn-secondary"><Pencil className="w-4 h-4" /> Edit</Link>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-5">
            <h2 className="font-semibold text-gray-800 mb-4">Batch Details</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500">Course:</span> <span className="font-medium">{batch.course_name}</span></div>
              <div><span className="text-gray-500">Category:</span> <StatusBadge status={batch.category || ''} /></div>
              <div><span className="text-gray-500">Status:</span> <StatusBadge status={batch.status} /></div>
              <div><span className="text-gray-500">Batch Code:</span> <span className="font-mono">{batch.batch_code || '—'}</span></div>
              <div><span className="text-gray-500">Start:</span> <span className="font-medium">{fmtDate(batch.start_date)}</span></div>
              <div><span className="text-gray-500">End:</span> <span className="font-medium">{fmtDate(batch.end_date)}</span></div>
              <div><span className="text-gray-500">Instructor:</span> <span className="font-medium">{batch.instructor_name || '—'}</span></div>
              <div><span className="text-gray-500">Venue:</span> <span className="font-medium">{batch.venue || '—'}</span></div>
              <div><span className="text-gray-500">Fee:</span> <span className="font-medium">{fmt(batch.actual_fee)}</span></div>
              <div><span className="text-gray-500">Age Range:</span> <span className="font-medium">{batch.age_min && batch.age_max ? `${batch.age_min}–${batch.age_max} yrs` : '—'}</span></div>
              {timeSlots.length > 0 && (
                <div className="col-span-2">
                  <span className="text-gray-500">Time Slots:</span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {timeSlots.map((s, i) => <span key={i} className="badge bg-primary-50 text-primary-700">{s}</span>)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Registrations */}
          <div className="card">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-800">Registrations ({regs.length})</h2>
              {canEdit && ['open', 'in_progress'].includes(batch.status) && (
                <Link to={`/registrations/new?batch_id=${id}`} className="btn-primary btn-sm">
                  <Plus className="w-3 h-3" /> Add
                </Link>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">Reg ID</th>
                    <th className="table-header">Student</th>
                    <th className="table-header">Age</th>
                    <th className="table-header">Phone</th>
                    <th className="table-header">Paid</th>
                    <th className="table-header">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {regs.map(r => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="table-cell">
                        <Link to={`/registrations/${r.id}`} className="font-mono text-xs text-primary-600 hover:underline">{r.registration_id}</Link>
                      </td>
                      <td className="table-cell font-medium">{r.student_name}</td>
                      <td className="table-cell">{r.age}</td>
                      <td className="table-cell">{r.phone}</td>
                      <td className="table-cell font-medium text-green-700">{fmt(r.amount_paid || 0)}</td>
                      <td className="table-cell"><StatusBadge status={r.status} /></td>
                    </tr>
                  ))}
                  {regs.length === 0 && (
                    <tr><td colSpan={6} className="py-8 text-center text-gray-400">No registrations yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Performance sidebar */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="font-semibold text-gray-800 mb-4">Performance Metrics</h2>
            {successStatus && (
              <div className="mb-4 flex justify-center">
                <SuccessIndicator status={successStatus as any} />
              </div>
            )}
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">Enrollment</span>
                  <span className="font-medium">{batch.enrolled}/{batch.max_capacity}</span>
                </div>
                <FillRateBar value={fillRate} />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">Revenue Achievement</span>
                  <span className="font-medium">{revAchievement.toFixed(1)}%</span>
                </div>
                <div className="bg-gray-200 rounded-full h-2">
                  <div className={`h-2 rounded-full ${revAchievement >= 70 ? 'bg-green-500' : revAchievement >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(revAchievement, 100)}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="card p-5 space-y-3">
            <h2 className="font-semibold text-gray-800">Revenue</h2>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Actual</span>
              <span className="font-bold text-green-700">{fmt(batch.actual_revenue || 0)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Projected</span>
              <span className="font-medium">{fmt(batch.projected_revenue || 0)}</span>
            </div>
            <div className="flex justify-between text-sm border-t pt-2">
              <span className="text-gray-500">Variance</span>
              <span className={`font-medium ${(batch.actual_revenue || 0) >= (batch.projected_revenue || 0) ? 'text-green-600' : 'text-red-600'}`}>
                {fmt((batch.actual_revenue || 0) - (batch.projected_revenue || 0))}
              </span>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-semibold text-gray-800 mb-2">Seats</h2>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Available</span>
              <span className="font-medium">{batch.seats_available}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Enrolled</span>
              <span className="font-medium">{batch.enrolled}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total capacity</span>
              <span className="font-medium">{batch.max_capacity}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
