import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from './Icons'

interface Props {
  title: string
  subtitle?: string
  back?: string
  actions?: React.ReactNode
}

export default function PageHeader({ title, subtitle, back, actions }: Props) {
  const navigate = useNavigate()
  return (
    <div className="flex items-start justify-between mb-6 gap-4">
      <div className="flex items-start gap-3">
        {back && (
          <button
            onClick={() => navigate(back)}
            className="mt-0.5 p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </div>
  )
}
