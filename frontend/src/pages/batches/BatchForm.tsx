import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../../api/client'
import type { CourseType, User } from '../../types'
import PageHeader from '../../components/PageHeader'

const MONTHS: Record<string, string> = {
  january:'JAN', february:'FEB', march:'MAR', april:'APR', may:'MAY',
  june:'JUN', july:'JUL', august:'AUG', september:'SEP', october:'OCT',
  november:'NOV', december:'DEC',
  jan:'JAN', feb:'FEB', mar:'MAR', apr:'APR', jun:'JUN',
  jul:'JUL', aug:'AUG', sep:'SEP', oct:'OCT', nov:'NOV', dec:'DEC',
}
const SKIP = new Set(['and','the','for','a','of','in','at','by','to','&'])

function generateBatchCode(name: string): string {
  if (!name.trim()) return ''
  const words = name.trim().split(/[\s\-–]+/)
  let monthCode = '', yearCode = ''
  const significant: string[] = []
  for (const w of words) {
    const lower = w.toLowerCase()
    if (MONTHS[lower])          monthCode = MONTHS[lower]
    else if (/^20\d{2}$/.test(w)) yearCode = w.slice(2)
    else if (!SKIP.has(lower) && w.length > 0) significant.push(w)
  }
  const initials = significant.slice(0, 2).map(w => w[0].toUpperCase()).join('')
  const datePart = `${monthCode}${yearCode}`
  return [initials, datePart, '01'].filter(Boolean).join('-')
}

const blank = {
  course_type_id: '', batch_name: '', batch_code: '', start_date: '', end_date: '',
  time_slots_str: '', max_capacity: '', instructor_id: '', venue: '', actual_fee: '', status: 'draft'
}

export default function BatchForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(blank)
  const [courseTypes, setCourseTypes] = useState<CourseType[]>([])
  const [instructors, setInstructors] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const isEdit = Boolean(id)

  useEffect(() => {
    api.get('/course-types').then(r => setCourseTypes(r.data))
    api.get('/users/instructors').then(r => setInstructors(r.data))
    if (id) {
      api.get(`/batches/${id}`).then(r => {
        const d = r.data
        const slots = JSON.parse(d.time_slots || '[]')
        setForm({
          course_type_id: d.course_type_id, batch_name: d.batch_name, batch_code: d.batch_code || '',
          start_date: d.start_date, end_date: d.end_date,
          time_slots_str: slots.join(', '),
          max_capacity: d.max_capacity, instructor_id: d.instructor_id || '',
          venue: d.venue || '', actual_fee: d.actual_fee, status: d.status
        })
      })
    }
  }, [id])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  // Auto-fill fee from course type
  const handleCourseChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const ctId = e.target.value
    setForm(f => ({ ...f, course_type_id: ctId }))
    const ct = courseTypes.find(c => String(c.id) === ctId)
    if (ct && !form.actual_fee) setForm(f => ({ ...f, actual_fee: String(ct.default_fee) }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const slots = form.time_slots_str ? form.time_slots_str.split(',').map(s => s.trim()).filter(Boolean) : []
    const payload = {
      ...form,
      time_slots: slots,
      course_type_id: Number(form.course_type_id),
      max_capacity: Number(form.max_capacity),
      instructor_id: form.instructor_id ? Number(form.instructor_id) : null,
      actual_fee: Number(form.actual_fee),
      batch_code: form.batch_code || generateBatchCode(form.batch_name) || null,
      venue: form.venue || null,
    }
    try {
      if (isEdit) await api.put(`/batches/${id}`, payload)
      else await api.post('/batches', payload)
      toast.success(`Batch ${isEdit ? 'updated' : 'created'}!`)
      navigate('/batches')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Save failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title={isEdit ? 'Edit Batch' : 'New Batch'} back="/batches" />

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Course Type *</label>
            <select className="select" value={form.course_type_id} onChange={handleCourseChange} required>
              <option value="">Select course type</option>
              {courseTypes.map(ct => <option key={ct.id} value={ct.id}>{ct.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="select" value={form.status} onChange={set('status')}>
              <option value="draft">Draft</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Batch Name *</label>
            <input className="input" value={form.batch_name} onChange={set('batch_name')} required placeholder="e.g. Watercolor Painting – April 2026" />
          </div>
          <div>
            <label className="label">Batch Code</label>
            <input
              className="input"
              value={form.batch_code}
              onChange={set('batch_code')}
              placeholder={generateBatchCode(form.batch_name) || 'e.g. WC-APR26-01'}
            />
          </div>
          <div>
            <label className="label">Max Capacity *</label>
            <input type="number" className="input" value={form.max_capacity} onChange={set('max_capacity')} required min="1" placeholder="15" />
          </div>
          <div>
            <label className="label">Start Date *</label>
            <input type="date" className="input" value={form.start_date} onChange={set('start_date')} required />
          </div>
          <div>
            <label className="label">End Date *</label>
            <input type="date" className="input" value={form.end_date} onChange={set('end_date')} required />
          </div>
          <div>
            <label className="label">Instructor</label>
            <select className="select" value={form.instructor_id} onChange={set('instructor_id')}>
              <option value="">Select instructor</option>
              {instructors.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Venue</label>
            <input className="input" value={form.venue} onChange={set('venue')} placeholder="e.g. Studio A" />
          </div>
          <div>
            <label className="label">Actual Fee (₹) *</label>
            <input type="number" className="input" value={form.actual_fee} onChange={set('actual_fee')} required min="0" step="0.01" placeholder="4500" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Time Slots <span className="text-xs text-gray-400">(comma-separated)</span></label>
            <input className="input" value={form.time_slots_str} onChange={set('time_slots_str')} placeholder="Mon 4–6 PM, Wed 4–6 PM" />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Saving…' : isEdit ? 'Update Batch' : 'Create Batch'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate('/batches')}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
