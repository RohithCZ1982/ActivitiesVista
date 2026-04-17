import React, { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api, { fmt, exportCSV } from '../../api/client'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { Download, Printer } from '../../components/Icons'

export default function SalesReport() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const load = () => {
    setLoading(true)
    const params: any = {}
    if (from) params.from = from
    if (to) params.to = to
    api.get('/reports/sales-by-course', { params }).then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const totalRevenue = data.reduce((s, d) => s + d.total_revenue, 0)
  const totalEnrollments = data.reduce((s, d) => s + d.total_enrollments, 0)
  const totalBatches = data.reduce((s, d) => s + d.total_batches, 0)

  return (
    <div>
      <PageHeader
        title="Sales Report by Course Type"
        back="/reports"
        actions={
          <div className="flex gap-2">
            <button onClick={() => exportCSV(data, 'sales-report.csv')} className="btn-secondary btn-sm no-print">
              <Download className="w-4 h-4" /> CSV
            </button>
            <button onClick={() => window.print()} className="btn-secondary btn-sm no-print">
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        }
      />

      <div className="space-y-4 no-print mb-4">
        <div className="card p-4 flex gap-4 flex-wrap items-end">
          <div>
            <label className="label">From Date</label>
            <input type="date" className="input" value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="label">To Date</label>
            <input type="date" className="input" value={to} onChange={e => setTo(e.target.value)} />
          </div>
          <button onClick={load} className="btn-primary">Apply Filter</button>
          <button onClick={() => { setFrom(''); setTo(''); }} className="btn-secondary">Clear</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4 text-center">
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-2xl font-bold text-green-700">{fmt(totalRevenue)}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-sm text-gray-500">Total Enrollments</p>
          <p className="text-2xl font-bold text-blue-700">{totalEnrollments}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-sm text-gray-500">Total Batches</p>
          <p className="text-2xl font-bold text-primary-700">{totalBatches}</p>
        </div>
      </div>

      {/* Chart */}
      <div className="card p-5 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Revenue by Course</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data} margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => [fmt(v), 'Revenue']} />
            <Bar dataKey="total_revenue" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Revenue" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Course Name</th>
                  <th className="table-header">Category</th>
                  <th className="table-header">Batches</th>
                  <th className="table-header">Enrollments</th>
                  <th className="table-header">Total Revenue</th>
                  <th className="table-header">Avg Revenue/Batch</th>
                  <th className="table-header">Projected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.map(d => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="table-cell font-medium">{d.name}</td>
                    <td className="table-cell"><StatusBadge status={d.category} /></td>
                    <td className="table-cell">{d.total_batches}</td>
                    <td className="table-cell">{d.total_enrollments}</td>
                    <td className="table-cell font-bold text-green-700">{fmt(d.total_revenue)}</td>
                    <td className="table-cell">{fmt(d.avg_revenue_per_batch)}</td>
                    <td className="table-cell text-gray-500">{fmt(d.total_projected)}</td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-semibold">
                  <td className="table-cell" colSpan={2}>Total</td>
                  <td className="table-cell">{totalBatches}</td>
                  <td className="table-cell">{totalEnrollments}</td>
                  <td className="table-cell text-green-700">{fmt(totalRevenue)}</td>
                  <td className="table-cell" colSpan={2}></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
