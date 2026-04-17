import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { fmt } from '../../api/client'
import type { Batch } from '../../types'
import PageHeader from '../../components/PageHeader'

const blank = {
  batch_id: '', student_name: '', student_age: '', guardian_name: '', phone: '',
  email: '', is_offline: false, notes: '', amount_paid: '', payment_mode: 'cash'
}

export default function RegistrationForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState({ ...blank, batch_id: searchParams.get('batch_id') || '' })
  const [batches, setBatches] = useState<Batch[]>([])
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/batches', { params: { status: 'open' } }).then(r => {
      const inProg = api.get('/batches', { params: { status: 'in_progress' } })
      inProg.then(r2 => setBatches([...r.data, ...r2.data]))
    })
  }, [])

  useEffect(() => {
    if (form.batch_id) {
      const b = batches.find(b => String(b.id) === form.batch_id)
      setSelectedBatch(b || null)
      if (b) setForm(f => ({ ...f, amount_paid: String(b.actual_fee) }))
    }
  }, [form.batch_id, batches])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const r = await api.post('/registrations', {
        ...form,
        batch_id: Number(form.batch_id),
        student_age: Number(form.student_age),
        amount_paid: form.amount_paid ? Number(form.amount_paid) : 0,
      })
      toast.success(`Registration ${r.data.registration_id} created!`)
      navigate(`/registrations/${r.data.id}`)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title="New Registration" subtitle="Register a student for a batch" back="/registrations" />

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        {/* Batch selection */}
        <div>
          <label className="label">Batch *</label>
          <select className="select" value={form.batch_id} onChange={set('batch_id')} required>
            <option value="">Select a batch</option>
            {batches.map(b => (
              <option key={b.id} value={b.id}>
                {b.batch_name} — {b.course_name} ({b.seats_available} seats left)
              </option>
            ))}
          </select>
          {selectedBatch && (
            <div className="mt-2 p-3 bg-primary-50 rounded-lg text-xs text-primary-700">
              Fee: <strong>{fmt(selectedBatch.actual_fee)}</strong> | Age: {selectedBatch.age_min}–{selectedBatch.age_max} yrs | Seats left: <strong>{selectedBatch.seats_available}</strong>
            </div>
          )}
        </div>

        <div className="border-t pt-4">
          <p className="text-sm font-semibold text-gray-700 mb-3">Student Details</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Student Name *</label>
              <input className="input" value={form.student_name} onChange={set('student_name')} required placeholder="Full name" />
            </div>
            <div>
              <label className="label">Age *</label>
              <input type="number" className="input" value={form.student_age} onChange={set('student_age')} required min="1" max="100" placeholder="e.g. 10" />
            </div>
            <div>
              <label className="label">Guardian Name <span className="text-xs text-gray-400">(if student is a minor)</span></label>
              <input className="input" value={form.guardian_name} onChange={set('guardian_name')} placeholder="Parent/Guardian name" />
            </div>
            <div>
              <label className="label">Phone *</label>
              <input className="input" value={form.phone} onChange={set('phone')} required placeholder="9876543210" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={form.email} onChange={set('email')} placeholder="email@example.com" />
            </div>
          </div>
        </div>

        <div className="border-t pt-4">
          <p className="text-sm font-semibold text-gray-700 mb-3">Payment (Optional – can be added later)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Amount Paid (₹)</label>
              <input type="number" className="input" value={form.amount_paid} onChange={set('amount_paid')} min="0" step="0.01" placeholder="0" />
            </div>
            <div>
              <label className="label">Payment Mode</label>
              <select className="select" value={form.payment_mode} onChange={set('payment_mode')}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-primary-600"
              checked={form.is_offline} onChange={e => setForm(f => ({ ...f, is_offline: e.target.checked }))} />
            <span className="text-sm text-gray-700">Walk-in / Offline registration</span>
          </label>
        </div>

        <div>
          <label className="label">Notes</label>
          <textarea className="input" rows={2} value={form.notes} onChange={set('notes')} placeholder="Any additional notes…" />
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Registering…' : 'Complete Registration'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate('/registrations')}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
