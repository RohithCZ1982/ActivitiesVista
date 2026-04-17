import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { fmt, fmtDate } from '../../api/client'
import type { Payment } from '../../types'
import PageHeader from '../../components/PageHeader'
import { Plus } from '../../components/Icons'

export default function PaymentsList() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/payments').then(r => setPayments(r.data)).finally(() => setLoading(false))
  }, [])

  const modeIcon: Record<string, string> = { cash: '💵', upi: '📱', card: '💳', other: '🔄' }
  const typeColor: Record<string, string> = { full: 'bg-green-100 text-green-700', partial: 'bg-yellow-100 text-yellow-700', refund: 'bg-red-100 text-red-700' }

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle={`${payments.length} transaction${payments.length !== 1 ? 's' : ''}`}
        actions={<Link to="/payments/new" className="btn-primary"><Plus className="w-4 h-4" /> Add Payment</Link>}
      />

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Date</th>
                  <th className="table-header">Student</th>
                  <th className="table-header">Course / Batch</th>
                  <th className="table-header">Reg ID</th>
                  <th className="table-header">Amount</th>
                  <th className="table-header">Mode</th>
                  <th className="table-header">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="table-cell">{fmtDate(p.payment_date)}</td>
                    <td className="table-cell font-medium">{p.student_name}</td>
                    <td className="table-cell">
                      <div>{p.course_name}</div>
                      <div className="text-xs text-gray-400">{p.batch_name}</div>
                    </td>
                    <td className="table-cell font-mono text-xs">{p.reg_ref}</td>
                    <td className="table-cell font-bold text-gray-900">{fmt(p.amount)}</td>
                    <td className="table-cell capitalize">{modeIcon[p.mode]} {p.mode.toUpperCase()}</td>
                    <td className="table-cell"><span className={`badge ${typeColor[p.payment_type]}`}>{p.payment_type}</span></td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td colSpan={7} className="py-12 text-center text-gray-400">No payments recorded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
