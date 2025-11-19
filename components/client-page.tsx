'use client'

import { useState } from 'react'
import { Home, Gift, Truck, Tag, MoreHorizontal } from 'lucide-react'
import { RewardsScreen } from '@/components/rewards-screen'
import { LoyaltyCardScreen } from '@/components/loyalty-card-screen'

interface ClientPageProps {
  defaultEmail: string
}

export function ClientPage({ defaultEmail }: ClientPageProps) {
  const [activeTab, setActiveTab] = useState('rewards')

  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-100">
      {/* Mobile container */}
      <div className="relative h-[844px] w-[390px] overflow-hidden rounded-[3rem] border-8 border-gray-800 bg-white shadow-2xl">
        {/* Status bar */}
        <div className="flex h-11 items-center justify-between bg-white px-6">
          <span className="text-sm font-semibold">8:45</span>
          <div className="flex-1" />
          <div className="flex items-center gap-1">
            <div className="flex gap-0.5">
              <div className="h-3 w-0.5 bg-gray-800" />
              <div className="h-3 w-0.5 bg-gray-800" />
              <div className="h-3 w-0.5 bg-gray-800" />
              <div className="h-3 w-0.5 bg-gray-400" />
            </div>
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
              <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" />
            </svg>
            <span className="text-xs font-semibold">95</span>
          </div>
        </div>

        {/* Main content */}
        <div className="h-[calc(100%-88px-44px)] overflow-y-auto">
          {activeTab === 'rewards' && <RewardsScreen defaultEmail={defaultEmail} />}
          {activeTab === 'card' && <LoyaltyCardScreen />}
        </div>

        {/* Bottom navigation */}
        <div className="absolute bottom-0 left-0 right-0 border-t bg-white">
          <div className="flex h-[88px] items-center justify-around px-4 pb-6">
            <button className="flex flex-col items-center gap-1">
              <Home className="h-6 w-6 text-gray-400" />
              <span className="text-xs text-gray-600">Inicio</span>
            </button>
            <button 
              onClick={() => setActiveTab('rewards')}
              className="flex flex-col items-center gap-1"
            >
              <Gift className={`h-6 w-6 ${activeTab === 'rewards' ? 'text-yellow-500' : 'text-gray-400'}`} />
              <span className={`text-xs ${activeTab === 'rewards' ? 'text-yellow-500' : 'text-gray-600'}`}>MiM</span>
              {activeTab === 'rewards' && <div className="mt-0.5 h-1 w-8 rounded-full bg-yellow-500" />}
            </button>
            <button className="flex flex-col items-center gap-1">
              <Truck className="h-6 w-6 text-gray-400" />
              <span className="text-xs text-gray-600">McDelivery</span>
            </button>
            <button className="flex flex-col items-center gap-1">
              <Tag className="h-6 w-6 text-gray-400" />
              <span className="text-xs text-gray-600">Ofertas</span>
            </button>
            <button className="flex flex-col items-center gap-1">
              <MoreHorizontal className="h-6 w-6 text-gray-400" />
              <span className="text-xs text-gray-600">Más</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
