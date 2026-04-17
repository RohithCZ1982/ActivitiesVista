import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Home, BookOpen, Calendar, Users, CreditCard, ChartBar, Cog, Globe, LogOut, Palette, X } from './Icons'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: Home, roles: ['admin', 'staff', 'instructor'] },
  { to: '/courses', label: 'Course Types', icon: BookOpen, roles: ['admin', 'staff'] },
  { to: '/batches', label: 'Batches', icon: Calendar, roles: ['admin', 'staff', 'instructor'] },
  { to: '/registrations', label: 'Registrations', icon: Users, roles: ['admin', 'staff'] },
  { to: '/payments', label: 'Payments', icon: CreditCard, roles: ['admin', 'staff'] },
  { to: '/reports', label: 'Reports', icon: ChartBar, roles: ['admin', 'staff'] },
  { to: '/browse', label: 'Public Browse', icon: Globe, roles: ['admin', 'staff'] },
  { to: '/settings', label: 'Settings', icon: Cog, roles: ['admin'] },
]

export default function Sidebar({ onClose }: { onClose: () => void }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const filtered = navItems.filter(item => user && item.roles.includes(user.role))

  return (
    <div className="h-full bg-gray-900 text-white flex flex-col">
      {/* Logo */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <Palette className="w-7 h-7 text-primary-400" />
          <div>
            <div className="font-bold text-white leading-none">CourseVista</div>
            <div className="text-xs text-gray-400">Art & Craft</div>
          </div>
        </div>
        <button onClick={onClose} className="p-1 rounded hover:bg-gray-700 lg:hidden">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {filtered.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <item.icon className="w-4 h-4 flex-shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-3 border-t border-gray-700">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-white truncate">{user?.name}</div>
            <div className="text-xs text-gray-400 capitalize">{user?.role}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-300 hover:bg-gray-800 hover:text-white rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  )
}
