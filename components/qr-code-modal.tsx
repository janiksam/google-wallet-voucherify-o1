'use client'

import { useState, useEffect } from 'react'
import QRCode from 'qrcode'

interface CustomerData {
  name: string
  points: string
  loyaltyCode: string
  email: string
}

interface QRCodeModalProps {
  onClose: () => void
  email?: string
  customerData?: CustomerData
}

export function QRCodeModal({ onClose, email = 'demo@example.com', customerData }: QRCodeModalProps) {
  const [loading, setLoading] = useState(false)
  const [walletUrl, setWalletUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDemoMode, setIsDemoMode] = useState(false)
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('')

  useEffect(() => {
    if (customerData?.loyaltyCode) {
      QRCode.toDataURL(customerData.loyaltyCode, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      }).then(url => {
        setQrCodeDataUrl(url)
      }).catch(err => {
        console.error('Error generating QR code:', err)
      })
    }
  }, [customerData?.loyaltyCode])

  const handleAddToWallet = async () => {
    setLoading(true)
    setError(null)

    try {
      console.log('[v0] Requesting wallet pass for email:', email)
      
      const response = await fetch('/api/create-wallet-pass', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      })

      console.log('[v0] Response status:', response.status)

      if (!response.ok) {
        const errorData = await response.json()
        console.error('[v0] API error response:', errorData)
        throw new Error(errorData.details || errorData.error || 'Failed to create wallet pass')
      }

      const data = await response.json()
      console.log('[v0] Success response:', data)
      
      if (data.demoMode) {
        setIsDemoMode(true)
        setError('Demo mode: Deploy to production with Google Wallet credentials to enable real integration')
      } else if (data.saveUrl) {
        window.open(data.saveUrl, '_blank')
        setWalletUrl(data.saveUrl)
      }
    } catch (err: any) {
      console.error('[v0] Error adding to wallet:', err)
      setError(err.message || 'Failed to add to wallet')
    } finally {
      setLoading(false)
    }
  }

  const formatLoyaltyCode = (code: string) => {
    if (!code) return 'U168189' // Fallback
    return code.toUpperCase()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50">
      <div className="w-full max-w-[390px] animate-in slide-in-from-bottom rounded-t-3xl bg-gradient-to-br from-yellow-400 to-yellow-500 p-6 pb-8">
        <div className="mb-6 flex justify-center">
          <div className="h-1 w-12 rounded-full bg-white/50" />
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="mb-2 text-center text-xl font-bold text-gray-900">Tu código de Auto Mac</h2>
            <p className="text-center text-sm text-gray-800">Menciona el código antes de ordenar</p>
          </div>

          <div className="rounded-2xl bg-yellow-400/50 p-6">
            <div className="mb-4 text-center text-4xl font-bold tracking-tight text-gray-900 break-all">
              {customerData?.loyaltyCode ? formatLoyaltyCode(customerData.loyaltyCode) : 'Loading...'}
            </div>
            <div className="h-px bg-gray-800/20" />
          </div>

          <div>
            <p className="mb-4 text-center text-sm font-semibold text-gray-900">
              Código de Pantallas Digitales / Mostrador
            </p>
            <p className="mb-4 text-center text-xs text-gray-800">Escanea el código en el restaurante</p>
            
            <div className="flex justify-center">
              <div className="rounded-2xl bg-white p-6">
                {qrCodeDataUrl ? (
                  <img src={qrCodeDataUrl || "/placeholder.svg"} alt="QR Code" className="h-40 w-40" />
                ) : (
                  <div className="h-40 w-40 flex items-center justify-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-gray-900" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={handleAddToWallet}
            disabled={loading}
            className="w-full rounded-full bg-[#1a1a1a] hover:bg-[#2d2d2d] py-3.5 px-6 text-center flex items-center justify-center gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span className="text-white font-medium text-base">Creando pase...</span>
              </>
            ) : (
              <>
                <svg className="h-8 w-8" viewBox="0 0 48 48" fill="none">
                  <rect width="48" height="48" rx="12" fill="url(#wallet-gradient)"/>
                  <path d="M38 20V16c0-2.2-1.8-4-4-4H14c-2.2 0-4 1.8-4 4v16c0 2.2 1.8 4 4 4h20c2.2 0 4-1.8 4-4v-4" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                  <circle cx="32" cy="24" r="2" fill="white"/>
                  <defs>
                    <linearGradient id="wallet-gradient" x1="0" y1="0" x2="48" y2="48">
                      <stop offset="0%" stopColor="#FDB913"/>
                      <stop offset="25%" stopColor="#F37021"/>
                      <stop offset="50%" stopColor="#E03C31"/>
                      <stop offset="75%" stopColor="#963D97"/>
                      <stop offset="100%" stopColor="#009CDF"/>
                    </linearGradient>
                  </defs>
                </svg>
                <span className="text-white font-medium text-base">Add to Google Wallet</span>
              </>
            )}
          </button>

          {error && (
            <div className={`rounded-lg p-3 text-center text-sm ${isDemoMode ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}`}>
              {error}
            </div>
          )}

          <button 
            onClick={onClose}
            className="w-full rounded-2xl bg-white/50 py-3 text-center text-sm font-semibold text-gray-900 hover:bg-white/70"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
