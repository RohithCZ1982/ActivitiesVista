import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../../api/client'
import PageHeader from '../../components/PageHeader'

const blank = {
  name: '', description: '', category: 'both', age_min: '', age_max: '',
  duration_hours: '', duration_weeks: '', default_fee: '', materials_required: '',
  success_threshold_fill_rate: '', success_threshold_revenue: ''
}

export default function CourseTypeForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(blank)
  const [loading, setLoading] = useState(false)
  const isEdit = Boolean(id)

  useEffect(() => {
    if (id) {
      api.get(`/course-types/${id}`).then(r => {
        const d = r.data
        setForm({
          name: d.name, description: d.description || '', category: d.category,
          age_min: d.age_min ?? '', age_max: d.age_max ?? '',
          duration_hours: d.duration_hours ?? '', duration_weeks: d.duration_weeks ?? '',
          default_fee: d.default_fee, materials_required: d.materials_required || '',
          success_threshold_fill_rate: d.success_threshold_fill_rate ?? '',
          success_threshold_revenue: d.success_threshold_revenue ?? ''
        })
      })
    }
  }, [id])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const payload = {
      ...form,
      age_min: form.age_min !== '' ? Number(form.age_min) : null,
      age_max: form.age_max !== '' ? Number(form.age_max) : null,
      duration_hours: form.duration_hours !== '' ? Number(form.duration_hours) : null,
      duration_weeks: form.duration_weeks !== '' ? Number(form.duration_weeks) : null,
      default_fee: Number(form.default_fee),
      success_threshold_fill_rate: form.success_threshold_fill_rate !== '' ? Number(form.success_threshold_fill_rate) : null,
      success_threshold_revenue: form.success_threshold_revenue !== '' ? Number(form.success_threshold_revenue) : null,
    }
    try {
      if (isEdit) await api.put(`/course-types/${id}`, payload)
      else await api.post('/course-types', payload)
      toast.success(`Course type ${isEdit ? 'updated' : 'created'}!`)
      navigate('/courses')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Save failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title={isEdit ? 'Edit Course Type' : 'New Course Type'} back="/courses" />

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label">Course Name *</label>
            <input className="input" value={form.name} onChange={set('name')} required placeholder="e.g. Watercolor Painting" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description</label>
            <textarea className="input" rows={2} value={form.description} onChange={set('description')} placeholder="Brief description of this course" />
          </div>
          <div>
            <label className="label">Category *</label>
            <select className="select" value={form.category} onChange={set('category')} required>
              <option value="kids">Kids</option>
              <option value="adults">Adults</option>
              <option value="both">Kids & Adults</option>
            </select>
          </div>
          <div>
            <label className="label">Default Fee (₹) *</label>
            <input type="number" className="input" value={form.default_fee} onChange={set('default_fee')} required min="0" step="0.01" placeholder="4500" />
          </div>
          <div>
            <label className="label">Min Age</label>
            <input type="number" className="input" value={form.age_min} onChange={set('age_min')} min="1" max="100" placeholder="e.g. 6" />
          </div>
          <div>
            <label className="label">Max Age</label>
            <input type="number" className="input" value={form.age_max} onChange={set('age_max')} min="1" max="100" placeholder="e.g. 60" />
          </div>
          <div>
            <label className="label">Duration (hours/session)</label>
            <input type="number" className="input" value={form.duration_hours} onChange={set('duration_hours')} min="0.5" max="8" step="0.5" placeholder="2" />
          </div>
          <div>
            <label className="label">Duration (weeks)</label>
            <input type="number" className="input" value={form.duration_weeks} onChange={set('duration_weeks')} min="1" placeholder="8" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Materials Required</label>
            <input className="input" value={form.materials_required} onChange={set('materials_required')} placeholder="e.g. Watercolor set, brushes, paper" />
          </div>
        </div>

        <div className="border-t pt-4">
          <p className="text-sm font-medium text-gray-700 mb-3">Custom Success Thresholds <span className="text-xs font-normal text-gray-400">(leave blank to use global defaults)</span></p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Fill Rate Threshold (%)</label>
              <input type="number" className="input" value={form.success_threshold_fill_rate} onChange={set('success_threshold_fill_rate')} min="0" max="100" placeholder="70" />
            </div>
            <div>
              <label className="label">Revenue Achievement Threshold (%)</label>
              <input type="number" className="input" value={form.success_threshold_revenue} onChange={set('success_threshold_revenue')} min="0" max="100" placeholder="70" />
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Saving…' : isEdit ? 'Update Course Type' : 'Create Course Type'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate('/courses')}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
