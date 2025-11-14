'use client'

interface QRCodeModalProps {
  onClose: () => void
}

export function QRCodeModal({ onClose }: QRCodeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50">
      <div className="w-full max-w-[390px] animate-in slide-in-from-bottom rounded-t-3xl bg-gradient-to-br from-yellow-400 to-yellow-500 p-6 pb-8">
        {/* Handle bar */}
        <div className="mb-6 flex justify-center">
          <div className="h-1 w-12 rounded-full bg-white/50" />
        </div>

        {/* Content */}
        <div className="space-y-6">
          <div>
            <h2 className="mb-2 text-center text-xl font-bold text-gray-900">Tu código de Auto Mac</h2>
            <p className="text-center text-sm text-gray-800">Menciona el código antes de ordenar</p>
          </div>

          {/* Drive-thru code */}
          <div className="rounded-2xl bg-yellow-400/50 p-6">
            <div className="mb-4 text-center text-6xl font-bold tracking-wider text-gray-900">U16 81 89</div>
            <div className="h-px bg-gray-800/20" />
          </div>

          <div>
            <p className="mb-4 text-center text-sm font-semibold text-gray-900">
              Código de Pantallas Digitales / Mostrador
            </p>
            <p className="mb-4 text-center text-xs text-gray-800">Escanea el código en el restaurante</p>
            
            {/* QR Code */}
            <div className="flex justify-center">
              <div className="rounded-2xl bg-white p-6">
                <svg className="h-40 w-40" viewBox="0 0 200 200">
                  {/* QR code pattern */}
                  <rect x="10" y="10" width="50" height="50" fill="black" />
                  <rect x="20" y="20" width="30" height="30" fill="white" />
                  <rect x="140" y="10" width="50" height="50" fill="black" />
                  <rect x="150" y="20" width="30" height="30" fill="white" />
                  <rect x="10" y="140" width="50" height="50" fill="black" />
                  <rect x="20" y="150" width="30" height="30" fill="white" />
                  
                  {/* Middle pattern */}
                  <rect x="70" y="70" width="10" height="10" fill="black" />
                  <rect x="85" y="70" width="10" height="10" fill="black" />
                  <rect x="100" y="70" width="10" height="10" fill="black" />
                  <rect x="115" y="70" width="10" height="10" fill="black" />
                  <rect x="130" y="70" width="10" height="10" fill="black" />
                  
                  <rect x="70" y="85" width="10" height="10" fill="black" />
                  <rect x="100" y="85" width="10" height="10" fill="black" />
                  <rect x="130" y="85" width="10" height="10" fill="black" />
                  
                  <rect x="70" y="100" width="10" height="10" fill="black" />
                  <rect x="85" y="100" width="10" height="10" fill="black" />
                  <rect x="115" y="100" width="10" height="10" fill="black" />
                  <rect x="130" y="100" width="10" height="10" fill="black" />
                  
                  <rect x="70" y="115" width="10" height="10" fill="black" />
                  <rect x="100" y="115" width="10" height="10" fill="black" />
                  <rect x="130" y="115" width="10" height="10" fill="black" />
                  
                  <rect x="70" y="130" width="10" height="10" fill="black" />
                  <rect x="85" y="130" width="10" height="10" fill="black" />
                  <rect x="100" y="130" width="10" height="10" fill="black" />
                  <rect x="115" y="130" width="10" height="10" fill="black" />
                  <rect x="130" y="130" width="10" height="10" fill="black" />
                  
                  {/* Random data pattern */}
                  <rect x="75" y="15" width="5" height="5" fill="black" />
                  <rect x="85" y="15" width="5" height="5" fill="black" />
                  <rect x="95" y="20" width="5" height="5" fill="black" />
                  <rect x="105" y="15" width="5" height="5" fill="black" />
                  <rect x="120" y="25" width="5" height="5" fill="black" />
                  
                  <rect x="15" y="75" width="5" height="5" fill="black" />
                  <rect x="25" y="85" width="5" height="5" fill="black" />
                  <rect x="35" y="95" width="5" height="5" fill="black" />
                  <rect x="45" y="105" width="5" height="5" fill="black" />
                  
                  <rect x="155" y="75" width="5" height="5" fill="black" />
                  <rect x="165" y="85" width="5" height="5" fill="black" />
                  <rect x="175" y="95" width="5" height="5" fill="black" />
                  <rect x="185" y="105" width="5" height="5" fill="black" />
                  
                  <rect x="75" y="155" width="5" height="5" fill="black" />
                  <rect x="85" y="165" width="5" height="5" fill="black" />
                  <rect x="95" y="175" width="5" height="5" fill="black" />
                  <rect x="105" y="185" width="5" height="5" fill="black" />
                </svg>
              </div>
            </div>
          </div>

          {/* Close button */}
          <button 
            onClick={onClose}
            className="w-full rounded-2xl bg-white py-4 text-center text-base font-semibold text-gray-900 hover:bg-gray-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
