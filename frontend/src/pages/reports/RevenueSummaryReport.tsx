import React, { useEffect, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import api, { fmt, exportCSV } from '../../api/client'
import PageHeader from '../../components/PageHeader'
import { Download, Printer } from '../../components/Icons'

const COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

export default function RevenueSummaryReport() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const load = () => {
    setLoading(true)
    const params: any = {}
    if (from) params.from = from
    if (to) params.to = to
    api.get('/reports/revenue-summary', { params }).then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  return (
    <div>
      <PageHeader
        title="Revenue Summary"
        back="/reports"
        actions={
          <div className="flex gap-2 no-print">
            <button onClick={() => data && exportCSV(data.byMode, 'revenue-by-mode.csv')} className="btn-secondary btn-sm">
              <Download className="w-4 h-4" /> CSV
            </button>
            <button onClick={() => window.print()} className="btn-secondary btn-sm"><Printer className="w-4 h-4" /> Print</button>
          </div>
        }
      />

      <div className="card p-4 flex gap-4 flex-wrap items-end mb-4 no-print">
        <div>
          <label className="label">From</label>
          <input type="date" className="input" value={from} onChange={e => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" className="input" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        <button onClick={load} className="btn-primary">Apply</button>
        <button onClick={() => { setFrom(''); setTo(''); }} className="btn-secondary">Clear</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : data && (
        <div className="space-y-6">
          {/* Totals */}
          <div className="grid grid-cols-3 gap-4">
            <div className="card p-5 text-center">
              <p className="text-sm text-gray-500">Gross Revenue</p>
              <p className="text-2xl font-bold text-green-700">{fmt(data.totals?.gross_revenue || 0)}</p>
            </div>
            <div className="card p-5 text-center">
              <p className="text-sm text-gray-500">Total Refunds</p>
              <p className="text-2xl font-bold text-red-700">{fmt(data.totals?.total_refunds || 0)}</p>
            </div>
            <div className="card p-5 text-center">
              <p className="text-sm text-gray-500">Transactions</p>
              <p className="text-2xl font-bold text-blue-700">{data.totals?.total_transactions || 0}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Mode */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-800 mb-4">Revenue by Payment Mode</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={data.byMode} dataKey="total_amount" nameKey="mode" cx="50%" cy="50%" outerRadius={80} label={({ mode, total_amount }) => `${mode.toUpperCase()}: ${fmt(total_amount)}`}>
                    {data.byMode.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
              <table className="w-full mt-3 text-sm">
                <tbody>
                  {data.byMode.map((m: any, i: number) => (
                    <tr key={m.mode} className="border-t border-gray-100">
                      <td className="py-2 flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="uppercase font-medium">{m.mode}</span>
                      </td>
                      <td className="py-2 text-right">{m.transaction_count} txns</td>
                      <td className="py-2 text-right font-bold">{fmt(m.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* By Age Group */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-800 mb-4">Revenue by Age Group</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.byAgeGroup}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="age_group" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v: number) => [fmt(v), 'Revenue']} />
                  <Bar dataKey="revenue" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <table className="w-full mt-3 text-sm">
                <tbody>
                  {data.byAgeGroup.map((g: any) => (
                    <tr key={g.age_group} className="border-t border-gray-100">
                      <td className="py-2 font-medium">{g.age_group}</td>
                      <td className="py-2 text-right text-gray-500">{g.registrations} registrations</td>
                      <td className="py-2 text-right font-bold">{fmt(g.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* By Course */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Revenue by Course</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="table-header">Course Name</th>
                    <th className="table-header">Category</th>
                    <th className="table-header">Registrations</th>
                    <th className="table-header">Revenue</th>
                    <th className="table-header">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.byCourse.map((c: any) => (
                    <tr key={c.course_name} className="hover:bg-gray-50">
                      <td className="table-cell font-medium">{c.course_name}</td>
                      <td className="table-cell capitalize">{c.category}</td>
                      <td className="table-cell">{c.registrations}</td>
                      <td className="table-cell font-bold text-green-700">{fmt(c.revenue)}</td>
                      <td className="table-cell">
                        {data.totals?.gross_revenue > 0 ? ((c.revenue / data.totals.gross_revenue) * 100).toFixed(1) : 0}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
