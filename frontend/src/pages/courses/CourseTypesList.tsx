import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { fmt } from '../../api/client'
import type { CourseType } from '../../types'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { Plus, Pencil, Trash } from '../../components/Icons'
import { useAuth } from '../../context/AuthContext'

export default function CourseTypesList() {
  const [courses, setCourses] = useState<CourseType[]>([])
  const [loading, setLoading] = useState(true)
  const { isAdmin, canEdit } = useAuth()

  const load = () => api.get('/course-types').then(r => setCourses(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Permanently delete "${name}"? This cannot be undone.`)) return
    try {
      await api.delete(`/course-types/${id}`)
      toast.success('Course type deleted')
      load()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete')
    }
  }

  return (
    <div>
      <PageHeader
        title="Course Types"
        subtitle={`${courses.length} course type${courses.length !== 1 ? 's' : ''}`}
        actions={canEdit && (
          <Link to="/courses/new" className="btn-primary">
            <Plus className="w-4 h-4" /> New Course Type
          </Link>
        )}
      />

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Name</th>
                  <th className="table-header">Category</th>
                  <th className="table-header">Age Range</th>
                  <th className="table-header">Duration</th>
                  <th className="table-header">Default Fee</th>
                  <th className="table-header">Success Threshold</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {courses.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="font-medium text-gray-900">{c.name}</div>
                      {c.description && <div className="text-xs text-gray-400 mt-0.5 max-w-xs truncate">{c.description}</div>}
                    </td>
                    <td className="table-cell"><StatusBadge status={c.category} /></td>
                    <td className="table-cell">
                      {c.age_min != null && c.age_max != null ? `${c.age_min}–${c.age_max} yrs` : c.age_min ? `${c.age_min}+ yrs` : '—'}
                    </td>
                    <td className="table-cell">
                      {c.duration_weeks ? `${c.duration_weeks} wks` : '—'}
                      {c.duration_hours ? ` / ${c.duration_hours}h per session` : ''}
                    </td>
                    <td className="table-cell font-medium">{fmt(c.default_fee)}</td>
                    <td className="table-cell">
                      {c.success_threshold_fill_rate
                        ? <span className="text-xs">{c.success_threshold_fill_rate}% fill / {c.success_threshold_revenue}% rev</span>
                        : <span className="text-xs text-gray-400">Global default</span>}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        {canEdit && (
                          <Link to={`/courses/${c.id}/edit`} className="btn btn-secondary btn-sm">
                            <Pencil className="w-3 h-3" />
                          </Link>
                        )}
                        {isAdmin && (
                          <button onClick={() => handleDelete(c.id, c.name)} className="btn btn-danger btn-sm">
                            <Trash className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {courses.length === 0 && (
                  <tr><td colSpan={7} className="py-12 text-center text-gray-400">No course types yet. <Link to="/courses/new" className="text-primary-600 hover:underline">Add one</Link></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
