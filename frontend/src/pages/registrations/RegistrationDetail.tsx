import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { fmt, fmtDate } from '../../api/client'
import type { Registration, Payment } from '../../types'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { Plus } from '../../components/Icons'
import { useAuth } from '../../context/AuthContext'
import PaymentModal from '../payments/PaymentModal'

export default function RegistrationDetail() {
  const { id } = useParams()
  const [reg, setReg] = useState<Registration & { payments: Payment[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [showPayModal, setShowPayModal] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const { canEdit, isAdmin } = useAuth()

  const load = () => api.get(`/registrations/${id}`).then(r => setReg(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [id])

  const handleCancel = async () => {
    setCancelling(true)
    try {
      await api.put(`/registrations/${id}/cancel`, { reason: cancelReason.trim() })
      toast.success('Registration cancelled')
      setShowCancelModal(false)
      setCancelReason('')
      load()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed') }
    finally { setCancelling(false) }
  }

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
  if (!reg) return <div className="text-center py-20 text-gray-500">Registration not found</div>

  return (
    <div className="max-w-3xl">
      <PageHeader title={reg.registration_id} subtitle="Registration Details" back="/registrations" />

      <div className="space-y-6">
        <div className="card p-5 grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">Status:</span> <StatusBadge status={reg.status} /></div>
          <div><span className="text-gray-500">Date:</span> <span className="font-medium">{fmtDate(reg.registration_date)}</span></div>
          <div><span className="text-gray-500">Student:</span> <span className="font-medium">{reg.student_name}</span></div>
          <div><span className="text-gray-500">Age:</span> <span className="font-medium">{reg.age}</span></div>
          {reg.guardian_name && <div><span className="text-gray-500">Guardian:</span> <span className="font-medium">{reg.guardian_name}</span></div>}
          <div><span className="text-gray-500">Phone:</span> <span className="font-medium">{reg.phone}</span></div>
          {reg.email && <div><span className="text-gray-500">Email:</span> <span className="font-medium">{reg.email}</span></div>}
          <div><span className="text-gray-500">Course:</span> <span className="font-medium">{reg.course_name}</span></div>
          <div><span className="text-gray-500">Batch:</span> <span className="font-medium">{reg.batch_name}</span></div>
          <div><span className="text-gray-500">Amount Paid:</span> <span className="font-bold text-green-700">{fmt(reg.amount_paid || 0)}</span></div>
          <div><span className="text-gray-500">Balance Due:</span>
            <span className={(reg.balance_due || 0) > 0 ? 'font-bold text-red-600 ml-1' : 'text-green-600 ml-1'}>{(reg.balance_due || 0) > 0 ? fmt(reg.balance_due || 0) : 'Paid in full'}</span>
          </div>
          {reg.is_offline === 1 && <div className="col-span-2"><span className="badge bg-orange-100 text-orange-700">Walk-in / Offline</span></div>}
          {reg.notes && (
            <div className="col-span-2">
              <span className="text-gray-500">Notes:</span>
              <span className={reg.status === 'cancelled' ? 'ml-1 text-red-600 font-medium' : 'ml-1'}>{reg.notes}</span>
            </div>
          )}
        </div>

        {/* Payments */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Payment History</h2>
            {canEdit && reg.status === 'active' && (
              <button onClick={() => setShowPayModal(true)} className="btn-primary btn-sm"><Plus className="w-3 h-3" /> Add Payment</button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Date</th>
                  <th className="table-header">Amount</th>
                  <th className="table-header">Mode</th>
                  <th className="table-header">Type</th>
                  <th className="table-header">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reg.payments.map(p => (
                  <tr key={p.id}>
                    <td className="table-cell">{fmtDate(p.payment_date)}</td>
                    <td className="table-cell font-medium">{fmt(p.amount)}</td>
                    <td className="table-cell capitalize">{p.mode}</td>
                    <td className="table-cell capitalize">{p.payment_type}</td>
                    <td className="table-cell text-gray-400">{p.transaction_reference || '—'}</td>
                  </tr>
                ))}
                {reg.payments.length === 0 && (
                  <tr><td colSpan={5} className="py-6 text-center text-gray-400">No payments recorded</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {canEdit && reg.status === 'active' && (
          <div className="flex gap-3">
            <button onClick={() => setShowCancelModal(true)} className="btn-danger btn-sm">Cancel Registration</button>
          </div>
        )}

        {/* Cancel Reason Modal */}
        {showCancelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Cancel Registration</h3>
              <p className="text-sm text-gray-500 mb-4">
                Cancelling <span className="font-medium text-gray-800">{reg.registration_id}</span> for <span className="font-medium text-gray-800">{reg.student_name}</span>.
              </p>
              <div className="mb-4">
                <label className="label">Reason for Cancellation <span className="text-gray-400 font-normal">(optional)</span></label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="e.g. Student moved, schedule conflict, health reasons…"
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  className="btn-secondary"
                  onClick={() => { setShowCancelModal(false); setCancelReason('') }}
                  disabled={cancelling}
                >
                  Go Back
                </button>
                <button
                  className="btn-danger"
                  onClick={handleCancel}
                  disabled={cancelling}
                >
                  {cancelling ? 'Cancelling…' : 'Confirm Cancel'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showPayModal && (
        <PaymentModal
          registrationId={reg.id}
          regRef={reg.registration_id}
          onClose={() => setShowPayModal(false)}
          onSaved={() => { setShowPayModal(false); load() }}
        />
      )}
    </div>
  )
}
