import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { GoogleAuth } from 'google-auth-library'

let credentials: any
try {
  const gac = process.env.GOOGLE_APPLICATION_CREDENTIALS
  if (gac && gac.trim().startsWith('{')) {
    // Environment variable contains JSON string
    credentials = JSON.parse(gac)
  } else {
    // Build credentials object from individual env vars
    const privateKey = process.env.GOOGLE_APPLICATION_PRIVATE_KEY || ''
    
    // Only replace \\n if it exists as escaped string, otherwise use as-is
    const formattedPrivateKey = privateKey.includes('\\n') 
      ? privateKey.replace(/\\n/g, '\n')
      : privateKey
    
    credentials = {
      client_email: process.env.GOOGLE_APPLICATION_CLIENT_EMAIL,
      private_key: formattedPrivateKey,
      type: 'service_account'
    }
    
    console.log('[v0] Loaded credentials from env vars')
    console.log('[v0] Client email:', credentials.client_email)
    console.log('[v0] Private key starts with:', formattedPrivateKey.substring(0, 30))
  }
} catch (err: any) {
  console.error('[v0] Failed to load Google credentials:', err.message)
}

const issuerId = process.env.ISSUER_ID
const baseUrl = process.env.GOOGLE_WALLET_API_URL || 'https://walletobjects.googleapis.com/walletobjects/v1'
const scopes = process.env.GOOGLE_WALLET_API_SCOPES || 'https://www.googleapis.com/auth/wallet_object.issuer'

const httpClient = new GoogleAuth({
  credentials: credentials,
  scopes: [scopes]
})

function verifyVoucherifySignature(req: NextRequest, rawBody: string): boolean {
  const secret = process.env.VOUCHERIFY_WEBHOOK_SECRET
  
  const skipSignature = process.env.SKIP_WEBHOOK_SIGNATURE !== 'false'
  if (skipSignature || !secret) {
    console.log('[v0] Skipping signature verification')
    return true
  }
  
  const receivedSignature = req.headers.get('x-voucherify-signature')
  
  if (!receivedSignature) {
    console.error('[v0] Missing x-voucherify-signature header')
    return false
  }
  
  const computedSignature = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')
  
  try {
    return crypto.timingSafeEqual(Buffer.from(computedSignature), Buffer.from(receivedSignature))
  } catch (e) {
    return false
  }
}

function makeObjectIdFromEmail(email: string) {
  const objectSuffix = String(email || '').replace(/[^\w.-]/g, '_')
  const objectPostFix = process.env.GOOGLE_WALLET_LOYALTY_CARD_OBJECT_POSTFIX
  return `${issuerId}.${objectSuffix}.${objectPostFix}`
}

async function patchGoogleWalletPoints(objectId: string, newPoints: string) {
  console.log('[v0] Patching Google Wallet object:', objectId, 'with points:', newPoints)
  
  const url = `${baseUrl}/genericObject/${encodeURIComponent(objectId)}?updateMask=textModulesData`
  const payload = {
    id: objectId,
    textModulesData: [
      { id: 'points', header: 'POINTS', body: String(newPoints) }
    ]
  }
  
  try {
    const response = await httpClient.request({
      url,
      method: 'PATCH',
      data: payload
    })
    console.log('[v0] Patch successful:', response.status)
    return response.data
  } catch (err: any) {
    console.error('[v0] Patch failed:', err.message)
    if (err.response) {
      console.error('[v0] Response status:', err.response.status)
      console.error('[v0] Response data:', err.response.data)
    }
    throw err
  }
}

export async function POST(req: NextRequest) {
  console.log('[v0] Webhook received')
  
  try {
    const rawBody = await req.text()
    
    if (!verifyVoucherifySignature(req, rawBody)) {
      console.error('[v0] Invalid signature')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    const payload = JSON.parse(rawBody)
    
    // Process async
    setImmediate(async () => {
      try {
        const customerEmail =
          payload.data?.holder?.email ??
          payload.data?.holder?.source_id ??
          payload.data?.customer?.email ??
          payload.data?.customer?.source_id ??
          ''

        const newPoints =
          payload.data?.transaction?.details?.balance?.balance ??
          payload.data?.loyalty_card?.balance ??
          payload.data?.voucher?.loyalty_card?.balance ??
          null

        console.log('[v0] Extracted:', { customerEmail, newPoints })

        if (!customerEmail || newPoints == null) {
          console.warn('[v0] Missing required fields')
          return
        }

        const objectId = makeObjectIdFromEmail(customerEmail)
        await patchGoogleWalletPoints(objectId, String(newPoints))
        console.log(`[v0] Successfully patched ${objectId} with ${newPoints} points`)
      } catch (err: any) {
        console.error('[v0] Error processing webhook:', err.message)
      }
    })

    return NextResponse.json({ received: true }, { status: 200 })
  } catch (error: any) {
    console.error('[v0] Webhook error:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  return NextResponse.json({ 
    status: 'ok',
    timestamp: new Date().toISOString()
  }, { status: 200 })
}
