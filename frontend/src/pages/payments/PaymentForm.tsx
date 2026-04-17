import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { fmt } from '../../api/client'
import type { Registration } from '../../types'
import PageHeader from '../../components/PageHeader'

export default function PaymentForm() {
  const navigate = useNavigate()
  const [regs, setRegs] = useState<Registration[]>([])
  const [showDueOnly, setShowDueOnly] = useState(false)
  const [form, setForm] = useState({
    registration_id: '', amount: '', mode: 'cash', payment_type: 'full',
    payment_date: new Date().toISOString().split('T')[0],
    transaction_reference: '', notes: ''
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/registrations', { params: { status: 'active' } }).then(r => setRegs(r.data))
  }, [])

  const visibleRegs = showDueOnly ? regs.filter(r => Number(r.balance_due) > 0) : regs

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleRegChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value
    const selected = regs.find(r => String(r.id) === id)
    setForm(f => ({
      ...f,
      registration_id: id,
      amount: selected && Number(selected.balance_due) > 0 ? String(Number(selected.balance_due)) : f.amount,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/payments', { ...form, registration_id: Number(form.registration_id), amount: Number(form.amount) })
      toast.success('Payment recorded!')
      navigate('/payments')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to record payment')
    } finally {
      setLoading(false)
    }
  }

  const selectedReg = regs.find(r => String(r.id) === form.registration_id)

  return (
    <div className="max-w-lg">
      <PageHeader title="Add Payment" back="/payments" />
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="label mb-0">Registration *</label>
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showDueOnly}
                onChange={e => { setShowDueOnly(e.target.checked); setForm(f => ({ ...f, registration_id: '', amount: '' })) }}
                className="w-4 h-4 accent-violet-600"
              />
              Show dues only
            </label>
          </div>
          <select className="select" value={form.registration_id} onChange={handleRegChange} required>
            <option value="">Select registration</option>
            {visibleRegs.map(r => (
              <option key={r.id} value={r.id}>
                {r.registration_id} — {r.student_name} ({r.batch_name}){Number(r.balance_due) > 0 ? ` · Due: ${fmt(Number(r.balance_due))}` : ''}
              </option>
            ))}
          </select>
          {selectedReg && (
            <div className="mt-1.5 flex gap-4 text-xs text-gray-500">
              <span>Fee: {fmt(Number(selectedReg.actual_fee))}</span>
              <span>Paid: {fmt(Number(selectedReg.amount_paid))}</span>
              <span className={Number(selectedReg.balance_due) > 0 ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                {Number(selectedReg.balance_due) > 0 ? `Due: ${fmt(Number(selectedReg.balance_due))}` : 'Fully paid'}
              </span>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Amount (₹) *</label>
            <input type="number" className="input" value={form.amount} onChange={set('amount')} required min="0.01" step="0.01" />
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
        <div>
          <label className="label">Notes</label>
          <textarea className="input" rows={2} value={form.notes} onChange={set('notes')} />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving…' : 'Record Payment'}</button>
          <button type="button" className="btn-secondary" onClick={() => navigate('/payments')}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
