import React, { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../../api/client'
import { X } from '../../components/Icons'

interface Props {
  registrationId: number
  regRef: string
  onClose: () => void
  onSaved: () => void
}

export default function PaymentModal({ registrationId, regRef, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    amount: '', mode: 'cash', payment_type: 'full',
    payment_date: new Date().toISOString().split('T')[0],
    transaction_reference: '', notes: ''
  })
  const [loading, setLoading] = useState(false)

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/payments', { ...form, registration_id: registrationId, amount: Number(form.amount) })
      toast.success('Payment recorded')
      onSaved()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to record payment')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="font-semibold text-gray-800">Add Payment — {regRef}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Amount (₹) *</label>
              <input type="number" className="input" value={form.amount} onChange={set('amount')} required min="0.01" step="0.01" placeholder="0.00" autoFocus />
            </div>
            <div>
              <label className="label">Date *</label>
              <input type="date" className="input" value={form.payment_date} onChange={set('payment_date')} required />
            </div>
            <div>
              <label className="label">Mode *</label>
              <select className="select" value={form.mode} onChange={set('mode')}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Type</label>
              <select className="select" value={form.payment_type} onChange={set('payment_type')}>
                <option value="full">Full Payment</option>
                <option value="partial">Partial Payment</option>
                <option value="refund">Refund</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Transaction Reference</label>
            <input className="input" value={form.transaction_reference} onChange={set('transaction_reference')} placeholder="UPI ref, cheque no., etc." />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Saving…' : 'Record Payment'}
            </button>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
