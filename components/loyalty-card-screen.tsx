'use client'

import { ArrowLeft } from 'lucide-react'

export function LoyaltyCardScreen() {
  const transactions = [
    {
      id: 1,
      status: 'Order paid booster burgers',
      points: 140,
      date: 'Oct. 3, 2025 8:44 AM',
      total: 'Q14.00',
      location: 'En restaurante'
    },
    {
      id: 2,
      status: 'Orden Finalizada',
      points: 140,
      date: 'Oct. 3, 2025 8:44 AM',
      total: 'Q14.00',
      location: 'En restaurante'
    },
    {
      id: 3,
      status: 'Orden Finalizada',
      points: 310,
      date: 'Oct. 3, 2025 8:23 AM',
      total: 'Q31.00',
      location: 'En restaurante'
    }
  ]

  return (
    <div className="min-h-full bg-white">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 py-4">
        <button className="rounded-full p-2 hover:bg-gray-100">
          <ArrowLeft className="h-6 w-6 text-gray-900" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">MiMcDonald's</h1>
      </div>

      {/* Loyalty card */}
      <div className="mx-6 mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-yellow-400 to-yellow-500 p-8 shadow-lg">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex h-16 w-24 items-center justify-center rounded-2xl bg-white">
            <span className="text-2xl font-bold text-red-600">Mi</span>
            <span className="text-2xl font-bold text-yellow-500">M</span>
          </div>
          <div className="h-12 w-12 overflow-hidden rounded-full bg-purple-600">
            <img 
              src="/cartoon-avatar.png" 
              alt="Avatar"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="mb-2">
          <p className="text-center text-lg font-medium text-gray-800">Mis puntos:</p>
          <h2 className="text-center text-5xl font-bold text-gray-900">14,574</h2>
        </div>

        <p className="mt-8 text-lg font-medium text-gray-800">Nelson Serrano</p>
      </div>

      {/* Transaction history */}
      <div className="px-6">
        <h2 className="mb-4 text-2xl font-bold text-gray-900">Mi historial</h2>
        
        <div className="space-y-6">
          {transactions.map((transaction) => (
            <div key={transaction.id} className="border-b border-gray-200 pb-6">
              <div className="mb-2 inline-block rounded-full bg-yellow-400 px-4 py-1">
                <span className="text-sm font-medium text-gray-900">{transaction.status}</span>
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-base font-bold text-gray-900">Has acumulado {transaction.points}</p>
                  <p className="text-base font-bold text-gray-900">Puntos MiMcDonald's</p>
                  <p className="mt-1 text-sm text-gray-600">{transaction.location}</p>
                  <p className="mt-1 text-sm text-gray-500">Total: {transaction.total}</p>
                </div>
                <span className="text-sm text-gray-500">{transaction.date}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
