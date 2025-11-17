import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'

const envClientEmail = process.env.GOOGLE_APPLICATION_CLIENT_EMAIL
const envPrivateKeyRaw = process.env.GOOGLE_APPLICATION_PRIVATE_KEY
const envPrivateKey = envPrivateKeyRaw ? envPrivateKeyRaw.replace(/\\n/g, '\n').trim() : undefined

const issuerId = process.env.ISSUER_ID
const baseUrl = process.env.GOOGLE_WALLET_API_URL || 'https://walletobjects.googleapis.com/walletobjects/v1'
const scopes = process.env.GOOGLE_WALLET_API_SCOPES || 'https://www.googleapis.com/auth/wallet_object.issuer'

async function getAccessToken() {
  if (!envClientEmail || !envPrivateKey) {
    throw new Error('Missing Google credentials')
  }

  const now = Math.floor(Date.now() / 1000)
  const claims = {
    iss: envClientEmail,
    scope: scopes,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  }

  const token = jwt.sign(claims, envPrivateKey, { algorithm: 'RS256' })

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${token}`
  })

  if (!response.ok) {
    throw new Error(`Failed to get access token: ${response.statusText}`)
  }

  const data = await response.json()
  return data.access_token
}

function verifyVoucherifySignature(req: NextRequest, rawBody: string) {
  const secret = process.env.VOUCHERIFY_WEBHOOK_SECRET
  
  const skipSignature = process.env.SKIP_WEBHOOK_SIGNATURE === 'true'
  if (skipSignature) {
    console.log('[v0] Skipping signature verification (SKIP_WEBHOOK_SIGNATURE=true)')
    return true
  }
  
  if (!secret) {
    console.log('[v0] VOUCHERIFY_WEBHOOK_SECRET not set — skipping signature verification')
    return true
  }
  
  const sigHeader = (
    req.headers.get('x-voucherify-signature') || 
    req.headers.get('x-voucherify-signature-sha256') ||
    req.headers.get('x-webhook-signature') ||
    ''
  ).toString()
  
  console.log('[v0] All webhook headers:', Object.fromEntries(req.headers.entries()))
  console.log('[v0] Webhook signature header:', sigHeader ? `present (${sigHeader.substring(0, 20)}...)` : 'missing')
  
  if (!sigHeader) {
    console.warn('[v0] No signature header found')
    return false
  }
  
  const hmac = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  console.log('[v0] Computed HMAC:', hmac.substring(0, 20) + '...')
  console.log('[v0] Received signature:', sigHeader.substring(0, 20) + '...')
  console.log('[v0] Lengths - computed:', hmac.length, 'received:', sigHeader.length)
  
  if (hmac === sigHeader) {
    console.log('[v0] Signature verified (string match)')
    return true
  }
  
  // Try timing-safe comparison only if lengths match
  if (hmac.length === sigHeader.length) {
    try {
      const isValid = crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(sigHeader))
      console.log('[v0] Signature verified (timing-safe):', isValid)
      return isValid
    } catch (e) {
      console.error('[v0] Signature comparison failed:', e)
      return false
    }
  }
  
  console.warn('[v0] Signature mismatch')
  return false
}

function makeObjectIdFromEmail(email: string) {
  const objectSuffix = String(email || '').replace(/[^\w.-]/g, '_')
  const objectPostFix = process.env.GOOGLE_WALLET_LOYALTY_CARD_OBJECT_POSTFIX
  return `${issuerId}.${objectSuffix}.${objectPostFix}`
}

async function patchGoogleWalletPoints(objectId: string, newPoints: string) {
  const accessToken = await getAccessToken()
  const url = `${baseUrl}/genericObject/${encodeURIComponent(objectId)}?updateMask=textModulesData`
  const payload = {
    id: objectId,
    textModulesData: [
      { id: 'points', header: 'POINTS', body: String(newPoints) }
    ]
  }
  
  console.log('[v0] Patching Google Wallet object:', objectId, 'with points:', newPoints)
  
  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error('[v0] Google Wallet PATCH failed:', response.status, errorText)
    throw new Error(`Failed to patch wallet object: ${response.statusText}`)
  }

  return response.json()
}

export async function POST(req: NextRequest) {
  console.log('[v0] ===== Webhook POST received =====')
  console.log('[v0] Method:', req.method)
  console.log('[v0] URL:', req.url)
  console.log('[v0] Headers:', Object.fromEntries(req.headers.entries()))
  
  try {
    const rawBody = await req.text()
    console.log('[v0] Raw body length:', rawBody.length)
    console.log('[v0] Raw body preview:', rawBody.substring(0, 500))
    
    const skipSignature = process.env.SKIP_WEBHOOK_SIGNATURE === 'true'
    if (!skipSignature && !verifyVoucherifySignature(req, rawBody)) {
      console.error('[v0] Invalid webhook signature')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
    
    console.log('[v0] Signature verified (or skipped)')

    const payload = JSON.parse(rawBody)
    console.log('[v0] Parsed payload keys:', Object.keys(payload))
    console.log('[v0] Payload type:', payload.type)
    console.log('[v0] Full payload:', JSON.stringify(payload, null, 2))

    // Process async
    ;(async () => {
      try {
        const customerEmail =
          payload.data?.holder?.email ??
          payload.data?.holder?.source_id ??
          payload.customer?.email ??
          payload.customer?.source_id ??
          ''

        const newPoints =
          payload.data?.transaction?.details?.balance?.balance ??
          payload.data?.voucher?.loyalty_card?.balance ??
          payload.loyalty_card?.balance ??
          null

        console.log('[v0] Extracted data:', { customerEmail, newPoints })

        if (!customerEmail || newPoints == null) {
          console.warn('[v0] Webhook missing required fields', { customerEmail, newPoints })
          return
        }

        const objectId = makeObjectIdFromEmail(customerEmail)
        console.log('[v0] Object ID:', objectId)
        
        await patchGoogleWalletPoints(objectId, newPoints)
        console.log('[v0] Successfully patched', objectId, 'with points=', newPoints)
      } catch (err: any) {
        console.error('[v0] Error processing Voucherify webhook:', err?.message, err?.stack)
      }
    })()

    return NextResponse.json({ received: true }, { status: 200 })
  } catch (error: any) {
    console.error('[v0] Webhook error:', error?.message, error?.stack)
    return NextResponse.json({ error: error?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  console.log('[v0] ===== Webhook GET received (health check) =====')
  console.log('[v0] URL:', req.url)
  return NextResponse.json({ 
    status: 'ok', 
    message: 'Voucherify webhook endpoint is ready',
    timestamp: new Date().toISOString()
  }, { status: 200 })
}
