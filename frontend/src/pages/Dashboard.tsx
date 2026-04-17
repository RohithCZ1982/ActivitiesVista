import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api, { fmt, fmtDate } from '../api/client'
import { AlertTriangle, Calendar, Users, CreditCard, ChartBar } from '../components/Icons'
import { useAuth } from '../context/AuthContext'

interface DashData {
  activeBatches: number
  totalStudents: number
  revenue: { month: number; quarter: number; ytd: number }
  top5Courses: { name: string; revenue: number; enrollments: number }[]
  lowEnrollmentAlerts: { id: number; batch_name: string; batch_code: string; start_date: string; fill_rate: number; course_name: string }[]
  recentRegs: { registration_id: string; registration_date: string; student_name: string; batch_name: string; course_name: string; amount_paid: number }[]
  monthlyRevenue: { month: string; revenue: number }[]
}

function KpiCard({ label, value, sub, color, icon: Icon }: any) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { isAdmin } = useAuth()
  const [data, setData] = useState<DashData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/reports/dashboard').then(r => setData(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )
  if (!data) return null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Welcome back! Here's what's happening today.</p>
      </div>

      {/* KPIs */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-2'}`}>
        <KpiCard label="Active Batches" value={data.activeBatches} sub="Open + In Progress" color="bg-primary-600" icon={Calendar} />
        <KpiCard label="Total Students" value={data.totalStudents} sub="All time" color="bg-blue-600" icon={Users} />
        {isAdmin && <KpiCard label="Revenue This Month" value={fmt(data.revenue.month)} sub={`YTD: ${fmt(data.revenue.ytd)}`} color="bg-green-600" icon={CreditCard} />}
        {isAdmin && <KpiCard label="Revenue This Quarter" value={fmt(data.revenue.quarter)} sub="Current quarter" color="bg-orange-500" icon={ChartBar} />}
      </div>

      {/* Low Enrollment Alerts */}
      {data.lowEnrollmentAlerts.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h2 className="font-semibold text-gray-800">Low Enrollment Alerts</h2>
            <span className="badge bg-amber-100 text-amber-700 ml-auto">{data.lowEnrollmentAlerts.length} batch{data.lowEnrollmentAlerts.length > 1 ? 'es' : ''}</span>
          </div>
          <div className="space-y-2">
            {data.lowEnrollmentAlerts.map(a => (
              <Link key={a.id} to={`/batches/${a.id}`}
                className="flex items-center justify-between p-3 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors">
                <div>
                  <span className="font-medium text-gray-800 text-sm">{a.batch_name}</span>
                  <span className="text-xs text-gray-500 ml-2">({a.course_name})</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-semibold text-amber-700">{a.fill_rate}% full</span>
                  <p className="text-xs text-gray-500">Starts {fmtDate(a.start_date)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Revenue Chart */}
          <div className="card p-5">
            <h2 className="font-semibold text-gray-800 mb-4">Monthly Revenue ({new Date().getFullYear()})</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.monthlyRevenue} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={v => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => [fmt(v), 'Revenue']} labelFormatter={l => `Month: ${l}`} />
                <Bar dataKey="revenue" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top 5 Courses */}
          <div className="card p-5">
            <h2 className="font-semibold text-gray-800 mb-4">Top Courses by Revenue</h2>
            <div className="space-y-3">
              {data.top5Courses.map((c, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-800 truncate">{c.name}</span>
                      <span className="text-sm font-bold text-gray-900 ml-2">{fmt(c.revenue)}</span>
                    </div>
                    <div className="mt-1 bg-gray-100 rounded-full h-1.5">
                      <div
                        className="bg-primary-500 h-1.5 rounded-full"
                        style={{ width: `${data.top5Courses[0].revenue > 0 ? (c.revenue / data.top5Courses[0].revenue) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Registration Enquiries */}
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Registration Enquiries</h2>
          <Link to="/registrations" className="text-sm text-primary-600 hover:text-primary-700">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Reg ID</th>
                <th className="table-header">Student</th>
                <th className="table-header">Course</th>
                <th className="table-header">Batch</th>
                {isAdmin && <th className="table-header">Amount Paid</th>}
                <th className="table-header">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.recentRegs.map(r => (
                <tr key={r.registration_id} className="hover:bg-gray-50">
                  <td className="table-cell font-mono text-xs">{r.registration_id}</td>
                  <td className="table-cell font-medium">{r.student_name}</td>
                  <td className="table-cell text-gray-500">{r.course_name}</td>
                  <td className="table-cell">{r.batch_name}</td>
                  {isAdmin && <td className="table-cell font-medium text-green-700">{fmt(r.amount_paid)}</td>}
                  <td className="table-cell text-gray-500">{fmtDate(r.registration_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
