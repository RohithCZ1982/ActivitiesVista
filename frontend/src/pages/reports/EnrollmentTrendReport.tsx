import React, { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts'
import api, { exportCSV } from '../../api/client'
import PageHeader from '../../components/PageHeader'
import { Download, Printer } from '../../components/Icons'

export default function EnrollmentTrendReport() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('monthly')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const load = () => {
    setLoading(true)
    const params: any = { period }
    if (from) params.from = from
    if (to) params.to = to
    api.get('/reports/enrollment-trend', { params }).then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [period])

  const totalKids = data.reduce((s, d) => s + d.kids, 0)
  const totalAdults = data.reduce((s, d) => s + d.adults, 0)
  const totalAll = data.reduce((s, d) => s + d.total, 0)

  return (
    <div>
      <PageHeader
        title="Enrollment Trend"
        back="/reports"
        actions={
          <div className="flex gap-2 no-print">
            <button onClick={() => exportCSV(data, 'enrollment-trend.csv')} className="btn-secondary btn-sm">
              <Download className="w-4 h-4" /> CSV
            </button>
            <button onClick={() => window.print()} className="btn-secondary btn-sm"><Printer className="w-4 h-4" /> Print</button>
          </div>
        }
      />

      <div className="card p-4 flex gap-4 flex-wrap items-end mb-4 no-print">
        <div>
          <label className="label">Period</label>
          <div className="flex gap-2">
            {['monthly', 'quarterly'].map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${period === p ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">From</label>
          <input type="date" className="input" value={from} onChange={e => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" className="input" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        <button onClick={load} className="btn-primary">Apply</button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-pink-700">{totalKids}</p>
          <p className="text-sm text-gray-500">Kids Enrollments</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-indigo-700">{totalAdults}</p>
          <p className="text-sm text-gray-500">Adult Enrollments</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-primary-700">{totalAll}</p>
          <p className="text-sm text-gray-500">Total Enrollments</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <>
          <div className="card p-5 mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Enrollment Trend — Kids vs Adults</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="kids" fill="#ec4899" name="Kids" radius={[4, 4, 0, 0]} />
                <Bar dataKey="adults" fill="#6366f1" name="Adults" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5 mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Total Enrollment Line</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="total" stroke="#7c3aed" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">Period</th>
                    <th className="table-header">Kids</th>
                    <th className="table-header">Adults</th>
                    <th className="table-header">Total</th>
                    <th className="table-header">Kids %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.map(d => (
                    <tr key={d.period} className="hover:bg-gray-50">
                      <td className="table-cell font-medium">{d.period}</td>
                      <td className="table-cell text-pink-700">{d.kids}</td>
                      <td className="table-cell text-indigo-700">{d.adults}</td>
                      <td className="table-cell font-bold">{d.total}</td>
                      <td className="table-cell">{d.total > 0 ? ((d.kids / d.total) * 100).toFixed(1) : 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
