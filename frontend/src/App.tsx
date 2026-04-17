import React, { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Layout from './components/Layout'

const Login = lazy(() => import('./pages/Login'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const CourseTypesList = lazy(() => import('./pages/courses/CourseTypesList'))
const CourseTypeForm = lazy(() => import('./pages/courses/CourseTypeForm'))
const BatchesList = lazy(() => import('./pages/batches/BatchesList'))
const BatchForm = lazy(() => import('./pages/batches/BatchForm'))
const BatchDetail = lazy(() => import('./pages/batches/BatchDetail'))
const RegistrationsList = lazy(() => import('./pages/registrations/RegistrationsList'))
const RegistrationForm = lazy(() => import('./pages/registrations/RegistrationForm'))
const RegistrationDetail = lazy(() => import('./pages/registrations/RegistrationDetail'))
const PaymentsList = lazy(() => import('./pages/payments/PaymentsList'))
const PaymentForm = lazy(() => import('./pages/payments/PaymentForm'))
const Reports = lazy(() => import('./pages/reports/Reports'))
const SalesReport = lazy(() => import('./pages/reports/SalesReport'))
const BatchPerformanceReport = lazy(() => import('./pages/reports/BatchPerformanceReport'))
const SuccessFailureReport = lazy(() => import('./pages/reports/SuccessFailureReport'))
const EnrollmentTrendReport = lazy(() => import('./pages/reports/EnrollmentTrendReport'))
const RevenueSummaryReport = lazy(() => import('./pages/reports/RevenueSummaryReport'))
const Settings = lazy(() => import('./pages/settings/Settings'))
const BrowseCourses = lazy(() => import('./pages/public/BrowseCourses'))
const PublicRegistration = lazy(() => import('./pages/public/PublicRegistration'))

const Spinner = () => (
  <div className="flex items-center justify-center h-64">
    <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
  </div>
)

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/browse" element={<BrowseCourses />} />
          <Route path="/browse/register/:batchId" element={<PublicRegistration />} />

          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/courses" element={<CourseTypesList />} />
            <Route path="/courses/new" element={<CourseTypeForm />} />
            <Route path="/courses/:id/edit" element={<CourseTypeForm />} />
            <Route path="/batches" element={<BatchesList />} />
            <Route path="/batches/new" element={<BatchForm />} />
            <Route path="/batches/:id" element={<BatchDetail />} />
            <Route path="/batches/:id/edit" element={<BatchForm />} />
            <Route path="/registrations" element={<RegistrationsList />} />
            <Route path="/registrations/new" element={<RegistrationForm />} />
            <Route path="/registrations/:id" element={<RegistrationDetail />} />
            <Route path="/payments" element={<PaymentsList />} />
            <Route path="/payments/new" element={<PaymentForm />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/reports/sales" element={<SalesReport />} />
            <Route path="/reports/batch-performance" element={<BatchPerformanceReport />} />
            <Route path="/reports/success-failure" element={<SuccessFailureReport />} />
            <Route path="/reports/enrollment-trend" element={<EnrollmentTrendReport />} />
            <Route path="/reports/revenue-summary" element={<RevenueSummaryReport />} />
            <Route path="/settings" element={<Settings />} />
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}
