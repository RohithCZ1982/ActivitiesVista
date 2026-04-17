import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { fmt, fmtDate } from '../../api/client'
import { Palette, CheckCircle, ArrowLeft } from '../../components/Icons'

export default function PublicRegistration() {
  const { batchId } = useParams()
  const [batch, setBatch] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState<any>(null)
  const [form, setForm] = useState({
    student_name: '', student_age: '', guardian_name: '', phone: '', email: ''
  })

  useEffect(() => {
    api.get(`/public/batches/${batchId}`).then(r => setBatch(r.data))
      .catch(() => setBatch(null))
      .finally(() => setLoading(false))
  }, [batchId])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const r = await api.post('/public/register', {
        batch_id: Number(batchId),
        ...form,
        student_age: Number(form.student_age)
      })
      setSuccess(r.data)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Registration failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const timeSlots: string[] = batch ? JSON.parse(batch.time_slots || '[]') : []

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-primary-700 to-indigo-700 text-white">
        <div className="max-w-2xl mx-auto px-4 py-5 flex items-center gap-3">
          <Palette className="w-7 h-7 text-primary-200" />
          <div>
            <span className="font-bold text-lg">CourseVista</span>
            <span className="text-primary-200 text-sm ml-2">Course Registration</span>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to="/browse" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to all courses
        </Link>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : !batch ? (
          <div className="text-center py-20 text-gray-500">
            <p className="font-medium mb-2">This batch is not available for registration</p>
            <Link to="/browse" className="btn-primary text-sm">Browse other courses</Link>
          </div>
        ) : success ? (
          <div className="card p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Registration Successful!</h2>
            <p className="text-gray-600 mb-4">{success.message}</p>
            <div className="bg-gray-50 rounded-xl p-4 text-left space-y-2 text-sm mb-6">
              <div><span className="text-gray-500">Registration ID:</span> <strong className="font-mono">{success.registration_id}</strong></div>
              <div><span className="text-gray-500">Student:</span> <strong>{success.student_name}</strong></div>
              <div><span className="text-gray-500">Batch:</span> <strong>{success.batch_name}</strong></div>
            </div>
            <p className="text-sm text-amber-700 bg-amber-50 p-3 rounded-lg mb-6">{success.note}</p>
            <Link to="/browse" className="btn-primary">Explore More Courses</Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Batch Info */}
            <div className="card p-5">
              <h2 className="font-bold text-xl text-gray-900 mb-1">{batch.course_name}</h2>
              {batch.description && <p className="text-gray-500 text-sm mb-3">{batch.description}</p>}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-400">Batch:</span> <span className="font-medium">{batch.batch_name}</span></div>
                <div><span className="text-gray-400">Fee:</span> <span className="font-bold text-primary-700">{fmt(batch.actual_fee)}</span></div>
                <div><span className="text-gray-400">Starts:</span> <span className="font-medium">{fmtDate(batch.start_date)}</span></div>
                <div><span className="text-gray-400">Ends:</span> <span className="font-medium">{fmtDate(batch.end_date)}</span></div>
                {batch.instructor_name && <div><span className="text-gray-400">Instructor:</span> <span className="font-medium">{batch.instructor_name}</span></div>}
                {batch.venue && <div><span className="text-gray-400">Venue:</span> <span className="font-medium">{batch.venue}</span></div>}
                <div><span className="text-gray-400">Age Range:</span> <span className="font-medium">{batch.age_min}–{batch.age_max} years</span></div>
                <div><span className="text-gray-400">Seats Left:</span> <span className="font-medium text-green-600">{batch.seats_available}</span></div>
                {timeSlots.length > 0 && (
                  <div className="col-span-2">
                    <span className="text-gray-400">Schedule:</span> <span className="font-medium">{timeSlots.join(' | ')}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Registration Form */}
            <form onSubmit={handleSubmit} className="card p-6 space-y-4">
              <h3 className="font-semibold text-gray-800 text-lg">Your Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="label">Full Name *</label>
                  <input className="input" value={form.student_name} onChange={set('student_name')} required placeholder="Student's full name" />
                </div>
                <div>
                  <label className="label">Age *</label>
                  <input type="number" className="input" value={form.student_age} onChange={set('student_age')} required min="1" max="100" placeholder="e.g. 10" />
                  {batch.age_min && <p className="text-xs text-gray-400 mt-1">Age range: {batch.age_min}–{batch.age_max} years</p>}
                </div>
                <div>
                  <label className="label">Phone Number *</label>
                  <input className="input" value={form.phone} onChange={set('phone')} required placeholder="10-digit mobile number" />
                </div>
                <div>
                  <label className="label">Guardian Name <span className="text-xs text-gray-400">(if under 18)</span></label>
                  <input className="input" value={form.guardian_name} onChange={set('guardian_name')} placeholder="Parent/Guardian name" />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input type="email" className="input" value={form.email} onChange={set('email')} placeholder="your@email.com" />
                </div>
              </div>
              <div className="bg-blue-50 text-blue-700 p-3 rounded-lg text-sm">
                <strong>Note:</strong> Payment can be made at the studio (cash/UPI). Our team will contact you to confirm your spot.
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
                {submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Registering…
                  </span>
                ) : `Register for ${batch.course_name} — ${fmt(batch.actual_fee)}`}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
