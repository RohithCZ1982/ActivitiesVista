import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../../api/client'
import type { User, AppConfig } from '../../types'
import PageHeader from '../../components/PageHeader'
import { Plus, Pencil } from '../../components/Icons'
import { useAuth } from '../../context/AuthContext'
import ActivityLogs from './ActivityLogs'

function ConfigPanel() {
  const [config, setConfig] = useState<Partial<AppConfig>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/config').then(r => setConfig(r.data)).finally(() => setLoading(false))
  }, [])

  const set = (k: keyof AppConfig) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setConfig(c => ({ ...c, [k]: e.target.value }))

  const save = async () => {
    setSaving(true)
    try {
      await api.put('/config', config)
      toast.success('Settings saved!')
    } catch { toast.error('Failed to save') } finally { setSaving(false) }
  }

  if (loading) return <div className="flex justify-center py-10"><div className="w-6 h-6 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="card p-6 space-y-5">
      <h2 className="font-semibold text-gray-800 text-lg">Business & System Configuration</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="label">Business Name</label>
          <input className="input" value={config.business_name || ''} onChange={set('business_name')} />
        </div>
        <div>
          <label className="label">Success Threshold – Fill Rate (%)</label>
          <input type="number" className="input" value={config.success_threshold_fill_rate || '70'} onChange={set('success_threshold_fill_rate')} min="0" max="100" />
          <p className="text-xs text-gray-400 mt-1">Batch is "Success" if fill rate ≥ this value</p>
        </div>
        <div>
          <label className="label">Success Threshold – Revenue Achievement (%)</label>
          <input type="number" className="input" value={config.success_threshold_revenue || '70'} onChange={set('success_threshold_revenue')} min="0" max="100" />
          <p className="text-xs text-gray-400 mt-1">Batch is "Success" if revenue achievement ≥ this value</p>
        </div>
        <div>
          <label className="label">Marginal Threshold (%)</label>
          <input type="number" className="input" value={config.marginal_threshold || '50'} onChange={set('marginal_threshold')} min="0" max="100" />
          <p className="text-xs text-gray-400 mt-1">Batch is "Failure" if both metrics fall below this</p>
        </div>
        <div>
          <label className="label">Low Enrollment Alert – Days Before Start</label>
          <input type="number" className="input" value={config.low_enrollment_alert_days || '7'} onChange={set('low_enrollment_alert_days')} min="1" />
        </div>
        <div>
          <label className="label">Low Enrollment Alert – Threshold (%)</label>
          <input type="number" className="input" value={config.low_enrollment_threshold || '30'} onChange={set('low_enrollment_threshold')} min="0" max="100" />
          <p className="text-xs text-gray-400 mt-1">Alert if fill rate below this when batch starts within the days above</p>
        </div>
      </div>
      <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save Settings'}</button>
    </div>
  )
}

function UserModal({ user, onClose, onSaved }: { user?: User; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', role: user?.role || 'staff', password: '', is_active: user ? (user as any).is_active : 1 })
  const [saving, setSaving] = useState(false)
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }))

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (user) await api.put(`/users/${user.id}`, form)
      else await api.post('/users', form)
      toast.success(user ? 'User updated' : 'User created')
      onSaved()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed') } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="px-6 py-4 border-b">
          <h2 className="font-semibold">{user ? 'Edit User' : 'New User'}</h2>
        </div>
        <form onSubmit={save} className="p-6 space-y-4">
          <div>
            <label className="label">Name *</label>
            <input className="input" value={form.name} onChange={set('name')} required />
          </div>
          <div>
            <label className="label">Email *</label>
            <input type="email" className="input" value={form.email} onChange={set('email')} required />
          </div>
          <div>
            <label className="label">Role *</label>
            <select className="select" value={form.role} onChange={set('role')}>
              <option value="admin">Admin / Manager</option>
              <option value="staff">Staff / Receptionist</option>
              <option value="instructor">Instructor</option>
            </select>
          </div>
          {!user && (
            <div>
              <label className="label">Password *</label>
              <input type="password" className="input" value={form.password} onChange={set('password')} required minLength={6} />
            </div>
          )}
          {user && (
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_active === 1} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked ? 1 : 0 }))} className="w-4 h-4 rounded" />
                <span className="text-sm">Active</span>
              </label>
            </div>
          )}
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving…' : 'Save'}</button>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function UsersPanel() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<{ open: boolean; user?: User }>({ open: false })

  const load = () => api.get('/users').then(r => setUsers(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const roleColors: Record<string, string> = { admin: 'bg-purple-100 text-purple-700', staff: 'bg-blue-100 text-blue-700', instructor: 'bg-green-100 text-green-700' }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b">
        <h2 className="font-semibold text-gray-800 text-lg">User Management</h2>
        <button onClick={() => setModal({ open: true })} className="btn-primary btn-sm"><Plus className="w-3 h-3" /> New User</button>
      </div>
      {loading ? (
        <div className="flex justify-center py-10"><div className="w-6 h-6 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Name</th>
                <th className="table-header">Email</th>
                <th className="table-header">Role</th>
                <th className="table-header">Status</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="table-cell font-medium">{u.name}</td>
                  <td className="table-cell">{u.email}</td>
                  <td className="table-cell"><span className={`badge ${roleColors[u.role] || 'bg-gray-100 text-gray-700'}`}>{u.role}</span></td>
                  <td className="table-cell"><span className={`badge ${(u as any).is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{(u as any).is_active ? 'Active' : 'Inactive'}</span></td>
                  <td className="table-cell">
                    <button onClick={() => setModal({ open: true, user: u })} className="btn btn-secondary btn-sm"><Pencil className="w-3 h-3" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {modal.open && <UserModal user={modal.user} onClose={() => setModal({ open: false })} onSaved={() => { setModal({ open: false }); load() }} />}
    </div>
  )
}

export default function Settings() {
  const [tab, setTab] = useState<'config' | 'users' | 'activity'>('config')
  return (
    <div>
      <PageHeader title="Settings" subtitle="Configure system settings and manage users" />
      <div className="flex gap-2 mb-6 flex-wrap">
        {(['config', 'users', 'activity'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            {t === 'config' ? 'Configuration' : t === 'users' ? 'User Management' : 'Activity Logs'}
          </button>
        ))}
      </div>
      {tab === 'config' && <ConfigPanel />}
      {tab === 'users' && <UsersPanel />}
      {tab === 'activity' && <ActivityLogs />}
    </div>
  )
}
