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
    if (!code) return 'U16 81 89' // Fallback
    // Split into groups for better readability
    return code.replace(/(.{2})/g, '$1 ').trim().toUpperCase()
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
            <div className="mb-4 text-center text-5xl font-bold tracking-wider text-gray-900">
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
            className="w-full rounded-2xl bg-white py-4 text-center text-base font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-900 border-t-transparent" />
                <span>Creando pase...</span>
              </>
            ) : (
              <>
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21.8 8.1h-2.9V6c0-1.1-.9-2-2-2H5.1c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h11.8c1.1 0 2-.9 2-2v-2.1h2.9c1.1 0 2-.9 2-2v-3.8c0-1.1-.9-2-2-2zm-4.9 9.9H5.1V6h11.8v12z"/>
                  <path d="M17.9 10.1v3.8h-1v-3.8h1z"/>
                </svg>
                <span>Agregar a Google Wallet</span>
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
