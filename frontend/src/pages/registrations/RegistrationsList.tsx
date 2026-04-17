import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { fmt, fmtDate } from '../../api/client'
import type { Registration } from '../../types'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { Plus, Eye, Search } from '../../components/Icons'
import { useAuth } from '../../context/AuthContext'

export default function RegistrationsList() {
  const [regs, setRegs] = useState<Registration[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('active')
  const { canEdit } = useAuth()

  const load = () => {
    setLoading(true)
    const params: any = {}
    if (search) params.search = search
    if (status !== 'all') params.status = status
    api.get('/registrations', { params }).then(r => setRegs(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [status])

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); load() }

  return (
    <div>
      <PageHeader
        title="Registrations"
        subtitle={`${regs.length} registration${regs.length !== 1 ? 's' : ''}`}
        actions={canEdit && <Link to="/registrations/new" className="btn-primary"><Plus className="w-4 h-4" /> New Registration</Link>}
      />

      <div className="flex gap-3 mb-4 flex-wrap">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-48">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="input pl-9" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, reg ID or phone…" />
          </div>
          <button type="submit" className="btn-secondary">Search</button>
        </form>
        {['all', 'active', 'cancelled', 'completed'].map(s => (
          <button key={s} onClick={() => setStatus(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors capitalize ${status === s ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Reg ID</th>
                  <th className="table-header">Student</th>
                  <th className="table-header">Course / Batch</th>
                  <th className="table-header">Date</th>
                  <th className="table-header">Paid</th>
                  <th className="table-header">Balance</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {regs.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="table-cell font-mono text-xs">{r.registration_id}</td>
                    <td className="table-cell">
                      <div className="font-medium">{r.student_name}</div>
                      {r.guardian_name && <div className="text-xs text-gray-400">Guardian: {r.guardian_name}</div>}
                    </td>
                    <td className="table-cell">
                      <div>{r.course_name}</div>
                      <div className="text-xs text-gray-400">{r.batch_name}</div>
                    </td>
                    <td className="table-cell">{fmtDate(r.registration_date)}</td>
                    <td className="table-cell font-medium text-green-700">{fmt(r.amount_paid || 0)}</td>
                    <td className="table-cell">
                      {(r.balance_due || 0) > 0 ? <span className="text-red-600 font-medium">{fmt(r.balance_due || 0)}</span> : <span className="text-green-600">—</span>}
                    </td>
                    <td className="table-cell"><StatusBadge status={r.status} /></td>
                    <td className="table-cell">
                      <Link to={`/registrations/${r.id}`} className="btn btn-secondary btn-sm"><Eye className="w-3 h-3" /></Link>
                    </td>
                  </tr>
                ))}
                {regs.length === 0 && (
                  <tr><td colSpan={8} className="py-12 text-center text-gray-400">No registrations found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
