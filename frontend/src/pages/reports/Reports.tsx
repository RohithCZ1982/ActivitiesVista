import React from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../context/AuthContext'

const ALL_REPORTS = [
  { to: '/reports/sales',            title: 'Sales by Course Type',     desc: 'Total revenue, batches, and enrollments per course',      icon: '📊', color: 'bg-blue-50 border-blue-200',   adminOnly: true },
  { to: '/reports/batch-performance', title: 'Batch Performance',        desc: 'Fill rate and success indicators for all batches',         icon: '📈', color: 'bg-green-50 border-green-200',  adminOnly: false },
  { to: '/reports/success-failure',   title: 'Success / Failure Analysis', desc: 'Color-coded success indicators with peer comparison',   icon: '🎯', color: 'bg-purple-50 border-purple-200', adminOnly: false },
  { to: '/reports/enrollment-trend',  title: 'Enrollment Trend',         desc: 'Monthly/quarterly breakdown of kids vs adults enrollments', icon: '📅', color: 'bg-orange-50 border-orange-200', adminOnly: false },
  { to: '/reports/revenue-summary',   title: 'Revenue Summary',          desc: 'Revenue by payment mode, age group, and course',          icon: '💰', color: 'bg-yellow-50 border-yellow-200', adminOnly: true },
]

export default function Reports() {
  const { isAdmin } = useAuth()
  const reports = ALL_REPORTS.filter(r => !r.adminOnly || isAdmin)
  return (
    <div>
      <PageHeader title="Reports & Analytics" subtitle="Export as CSV or print as PDF" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map(r => (
          <Link key={r.to} to={r.to}
            className={`card border-2 p-6 hover:shadow-md transition-all ${r.color} flex flex-col gap-3`}>
            <span className="text-3xl">{r.icon}</span>
            <div>
              <h3 className="font-semibold text-gray-900">{r.title}</h3>
              <p className="text-sm text-gray-600 mt-1">{r.desc}</p>
            </div>
            <span className="text-sm text-primary-600 font-medium mt-auto">View Report →</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
