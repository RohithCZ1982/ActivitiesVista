import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { fmt, fmtDate } from '../../api/client'
import { Palette, Search } from '../../components/Icons'

export default function BrowseCourses() {
  const [batches, setBatches] = useState<any[]>([])
  const [courseTypes, setCourseTypes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ category: '', course_type_id: '', from: '', to: '', min_fee: '', max_fee: '' })

  const load = () => {
    setLoading(true)
    const params: any = { ...filters }
    Object.keys(params).forEach(k => !params[k] && delete params[k])
    api.get('/public/batches', { params }).then(r => setBatches(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => {
    api.get('/public/course-types').then(r => setCourseTypes(r.data))
    load()
  }, [])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters(f => ({ ...f, [k]: e.target.value }))

  return (
    <div className="min-h-screen bg-white">

      {/* Hero */}
      <header className="bg-gray-900 text-white">
        <div className="max-w-5xl mx-auto px-4 pt-8 pb-12">

          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-2.5">
              <div className="bg-white/10 rounded-xl p-2">
                <Palette className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-base leading-tight">CourseVista</p>
                <p className="text-xs text-gray-400">Art & Craft Studio</p>
              </div>
            </div>
            <Link
              to="/login"
              className="text-xs px-3 py-1.5 rounded-full font-medium border border-gray-600 text-gray-300 hover:border-gray-400 hover:text-white transition-colors"
            >
              Staff Login
            </Link>
          </div>

          <div className="text-center">
            <p className="text-xs font-semibold tracking-widest uppercase text-gray-500 mb-3">Art & Craft Studio</p>
            <h1 className="text-5xl font-extrabold tracking-tight mb-4">Explore Our Courses</h1>
            <p className="text-gray-400 text-base max-w-md mx-auto">
              Painting · Drawing · Clay Modelling for kids & adults.
              Small batches, expert instructors.
            </p>
            <div className="flex justify-center gap-6 mt-6 text-sm text-gray-500">
              <span>{courseTypes.length} course types</span>
              <span className="text-gray-700">·</span>
              <span>{batches.length} open batches</span>
              <span className="text-gray-700">·</span>
              <span>Register online</span>
            </div>
          </div>
        </div>

        {/* Bottom edge */}
        <div className="h-px bg-gray-700" />
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* Filters */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Search className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-semibold text-gray-700">Filter Courses</span>
          </div>
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Category</label>
              <select className="select text-sm" value={filters.category} onChange={set('category')}>
                <option value="">All ages</option>
                <option value="kids">Kids</option>
                <option value="adults">Adults</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Course Type</label>
              <select className="select text-sm" value={filters.course_type_id} onChange={set('course_type_id')}>
                <option value="">All courses</option>
                {courseTypes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Starting From</label>
              <input type="date" className="input text-sm" value={filters.from} onChange={set('from')} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Max Fee (₹)</label>
              <input type="number" className="input text-sm w-32" value={filters.max_fee} onChange={set('max_fee')} placeholder="No limit" />
            </div>
            <button
              onClick={load}
              className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-700 text-white text-sm font-semibold transition-colors"
            >
              Search
            </button>
            {Object.values(filters).some(v => v) && (
              <button
                onClick={() => setFilters({ category: '', course_type_id: '', from: '', to: '', min_fee: '', max_fee: '' })}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 text-sm font-medium transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Cards */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-gray-900 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : batches.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">🎨</div>
            <p className="text-xl font-semibold text-gray-700 mb-1">No open batches found</p>
            <p className="text-sm text-gray-400">Try adjusting your filters or check back soon!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {batches.map(b => {
              const fillPct = Math.min(100, Math.round((b.enrolled / b.max_capacity) * 100))
              const urgent  = b.seats_available <= 3
              const catLabel = b.category === 'kids' ? 'Kids' : b.category === 'adults' ? 'Adults' : 'All ages'
              return (
                <div
                  key={b.id}
                  className="bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col hover:border-gray-400 hover:shadow-lg transition-all duration-200"
                >
                  {/* Top bar — solid black */}
                  <div className="h-1.5 bg-gray-900" />

                  <div className="p-5 flex flex-col flex-1">
                    {/* Title */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <h3 className="font-bold text-gray-900 leading-snug">{b.course_name}</h3>
                      <span className="flex-shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                        {catLabel}
                      </span>
                    </div>

                    {b.description && (
                      <p className="text-sm text-gray-500 mb-3 line-clamp-2 leading-relaxed">{b.description}</p>
                    )}

                    {/* Info */}
                    <div className="space-y-1.5 mb-3">
                      <InfoRow icon="📅" text={`${fmtDate(b.start_date)} → ${fmtDate(b.end_date)}`} />
                      {b.time_slots && JSON.parse(b.time_slots).length > 0 && (
                        <InfoRow icon="🕐" text={JSON.parse(b.time_slots).join(' · ')} />
                      )}
                      {b.age_min != null && (
                        <InfoRow icon="🎂" text={`Age ${b.age_min}–${b.age_max ?? '+'} years`} />
                      )}
                      {b.duration_weeks && (
                        <InfoRow icon="⏱" text={`${b.duration_weeks} weeks${b.duration_hours ? ` · ${b.duration_hours}h/session` : ''}`} />
                      )}
                    </div>

                    {b.materials_required && (
                      <div className="mb-3 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-500">
                        📦 <span className="font-medium text-gray-700">Materials:</span> {b.materials_required}
                      </div>
                    )}

                    {/* Seat bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-gray-400 mb-1">
                        <span>{b.enrolled}/{b.max_capacity} registered</span>
                        {urgent
                          ? <span className="font-semibold text-gray-900 animate-pulse">Only {b.seats_available} left!</span>
                          : <span>{b.seats_available} seats available</span>
                        }
                      </div>
                      <div className="bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-2 rounded-full bg-gray-900 transition-all"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-auto flex items-center justify-between">
                      <div>
                        <span className="text-2xl font-extrabold text-gray-900">{fmt(b.actual_fee)}</span>
                        <p className="text-xs text-gray-400">total fee</p>
                      </div>
                      <Link
                        to={`/browse/register/${b.id}`}
                        className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gray-900 hover:bg-gray-700 transition-colors"
                      >
                        Register →
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <p className="text-center text-xs text-gray-400 mt-10 pb-6">
          Questions? Contact us at the studio. &nbsp;·&nbsp;
          <Link to="/login" className="text-gray-600 hover:text-gray-900 transition-colors">Staff Login</Link>
        </p>
      </div>
    </div>
  )
}

function InfoRow({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="flex-shrink-0 mt-0.5 text-sm">{icon}</span>
      <span className="text-sm text-gray-500 leading-snug">{text}</span>
    </div>
  )
}
