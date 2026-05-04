import React, { useEffect, useState } from 'react'
import api from '../../api/client'

const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date)
}

export default function ActivityLogs() {
  const [logs, setLogs] = useState<any[]>([])
  const [summary, setSummary] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'logs' | 'summary'>('summary')
  const [days, setDays] = useState(30)

  useEffect(() => {
    fetchData()
  }, [days, view])

  const fetchData = async () => {
    setLoading(true)
    try {
      if (view === 'logs') {
        const { data } = await api.get(`/auth/audit-logs?days=${days}&limit=100`)
        setLogs(data)
      } else {
        const { data } = await api.get(`/auth/access-summary?days=${days}`)
        setSummary(data)
      }
    } catch (err) {
      console.error('Error fetching data:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Activity Logs</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setView('summary')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              view === 'summary'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            User Summary
          </button>
          <button
            onClick={() => setView('logs')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              view === 'logs'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Detailed Logs
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Show last {days} days
        </label>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="input max-w-xs"
        >
          <option value={1}>1 day</option>
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Loading...</p>
        </div>
      ) : view === 'summary' ? (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">User</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Role</th>
                <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                  Successful Logins
                </th>
                <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                  Failed Logins
                </th>
                <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                  Active Days
                </th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Last Access</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((user) => (
                <tr key={user.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-gray-900">{user.name}</p>
                      <p className="text-sm text-gray-600">{user.email}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center text-lg font-semibold text-green-600">
                    {user.successful_logins || 0}
                  </td>
                  <td className="px-6 py-4 text-center text-lg font-semibold text-red-600">
                    {user.failed_logins || 0}
                  </td>
                  <td className="px-6 py-4 text-center text-lg font-semibold text-primary-600">
                    {user.active_days || 0}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {user.last_access ? formatDate(new Date(user.last_access)) : 'Never'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {summary.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No activity recorded</p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Timestamp</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">User</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Action</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Entity</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {formatDate(new Date(log.created_at))}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      <p className="font-medium text-gray-900">{log.user_name || 'System'}</p>
                      <p className="text-gray-500">{log.user_email || '-'}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        log.action.includes('success')
                          ? 'bg-green-100 text-green-800'
                          : log.action.includes('failed')
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                  </td>
                  <td className="px-6 py-4 text-gray-600 font-mono text-xs">{log.ip_address}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No logs found</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
