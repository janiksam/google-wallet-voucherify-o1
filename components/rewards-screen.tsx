'use client'

import { useState, useEffect } from 'react'
import { ChevronRight, SlidersHorizontal } from 'lucide-react'
import { QRCodeModal } from '@/components/qr-code-modal'

interface RewardsScreenProps {
  defaultEmail: string
}

export function RewardsScreen({ defaultEmail }: RewardsScreenProps) {
  const [showQRModal, setShowQRModal] = useState(false)
  const [userEmail, setUserEmail] = useState(defaultEmail)
  const [emailInput, setEmailInput] = useState(defaultEmail)
  const [customerData, setCustomerData] = useState({
    name: 'Loading...',
    points: '0',
    loyaltyCode: '',
    email: userEmail
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchCustomerData = async () => {
      setLoading(true)
      try {
        const response = await fetch('/api/customer-data', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email: userEmail }),
        })

        if (response.ok) {
          const data = await response.json()
          setCustomerData(data)
        }
      } catch (error) {
        console.error('Error fetching customer data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchCustomerData()
  }, [userEmail])

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (emailInput.trim()) {
      setUserEmail(emailInput.trim())
    }
  }

  return (
    <>
      <div className="min-h-full bg-white px-6 py-4">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Mis recompensas</h1>
            <p className="text-sm text-gray-600">Disfruta y ahorra en McDonald's</p>
          </div>
          <button className="rounded-lg p-2 hover:bg-gray-100">
            <SlidersHorizontal className="h-5 w-5 text-gray-600" />
          </button>
        </div>

        {/* Email input field */}
        <form onSubmit={handleEmailSubmit} className="mb-4">
          <div className="flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Enter customer email"
              className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-500/20"
            />
            <button
              type="submit"
              className="rounded-lg bg-yellow-500 px-6 py-2 text-sm font-semibold text-gray-900 hover:bg-yellow-400 active:bg-yellow-600"
            >
              Load
            </button>
          </div>
        </form>

        {/* Points card */}
        <button 
          onClick={() => setShowQRModal(true)}
          className="mb-6 flex w-full items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-xl bg-yellow-400">
              <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-red-600">Mi</span>
              <span className="absolute inset-0 flex items-center justify-center translate-x-4 text-2xl font-bold text-yellow-500">M</span>
            </div>
            <span className="text-lg font-semibold text-gray-900">
              {loading ? 'Loading...' : `${parseInt(customerData.points).toLocaleString()} puntos`}
            </span>
          </div>
          <ChevronRight className="h-5 w-5 text-gray-400" />
        </button>

        {/* QR code card */}
        <div className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-yellow-400 to-yellow-500 p-6 shadow-lg">
          <button 
            onClick={() => setShowQRModal(true)}
            className="flex w-full flex-col items-center gap-4"
          >
            <div className="rounded-2xl bg-yellow-500/30 p-8">
              <svg className="h-16 w-16 text-gray-800" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="7" height="7" stroke="currentColor" strokeWidth="2" />
                <rect x="14" y="3" width="7" height="7" stroke="currentColor" strokeWidth="2" />
                <rect x="3" y="14" width="7" height="7" stroke="currentColor" strokeWidth="2" />
                <rect x="14" y="14" width="3" height="3" fill="currentColor" />
                <rect x="18" y="14" width="3" height="3" fill="currentColor" />
                <rect x="14" y="18" width="3" height="3" fill="currentColor" />
              </svg>
            </div>
            <p className="text-center text-base font-semibold text-gray-900">Tap para mostrar el código QR</p>
          </button>
        </div>

        {/* Rewards section */}
        <div className="mb-6">
          <h2 className="mb-4 text-xl font-bold text-gray-900">2,000 puntos</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
              <div className="mb-3 h-32 w-32 overflow-hidden rounded-full bg-gradient-to-br from-yellow-400 via-yellow-500 to-orange-400 p-1">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-white">
                  <img 
                    src="/french-fries-mcdonalds.jpg" 
                    alt="Papas pequeñas"
                    className="h-20 w-20 object-contain"
                  />
                </div>
              </div>
              <div className="mb-2 rounded-full border-2 border-red-600 px-3 py-1">
                <span className="text-sm font-bold text-red-600">2,000 pts</span>
              </div>
              <p className="text-center text-sm text-gray-700">Papas pequeñas por...</p>
            </div>

            <div className="flex flex-col items-center rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
              <div className="mb-3 h-32 w-32 overflow-hidden rounded-full bg-gradient-to-br from-yellow-400 via-yellow-500 to-orange-400 p-1">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-white">
                  <img 
                    src="/apple-pie-mcdonalds.jpg" 
                    alt="Pastel de manzana"
                    className="h-20 w-20 object-contain"
                  />
                </div>
              </div>
              <div className="mb-2 rounded-full border-2 border-red-600 px-3 py-1">
                <span className="text-sm font-bold text-red-600">2,000 pts</span>
              </div>
              <p className="text-center text-sm text-gray-700">Pastel de manzana p...</p>
            </div>
          </div>
        </div>
      </div>

      {showQRModal && (
        <QRCodeModal 
          email={userEmail} 
          customerData={customerData}
          onClose={() => setShowQRModal(false)} 
        />
      )}
    </>
  )
}
