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
  console.log('[v0] Getting Google OAuth access token...')
  
  if (!envClientEmail || !envPrivateKey) {
    console.error('[v0] Missing Google credentials:', {
      hasEmail: !!envClientEmail,
      hasPrivateKey: !!envPrivateKey
    })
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

  console.log('[v0] JWT claims:', { iss: envClientEmail, scope: scopes })

  let token
  try {
    token = jwt.sign(claims, envPrivateKey, { algorithm: 'RS256' })
    console.log('[v0] JWT signed successfully')
  } catch (err: any) {
    console.error('[v0] JWT signing failed:', err.message)
    throw err
  }

  console.log('[v0] Fetching OAuth token from Google...')
  
  let response
  try {
    response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${token}`
    })
    console.log('[v0] OAuth fetch completed, status:', response.status)
  } catch (err: any) {
    console.error('[v0] OAuth fetch failed:', err.message)
    console.error('[v0] Error details:', err)
    throw new Error(`OAuth fetch network error: ${err.message}`)
  }

  if (!response.ok) {
    const errorText = await response.text()
    console.error('[v0] OAuth token request failed:', response.status, errorText)
    throw new Error(`Failed to get access token: ${response.statusText}`)
  }

  const data = await response.json()
  console.log('[v0] Access token received successfully')
  return data.access_token
}

function verifyVoucherifySignature(req: NextRequest, rawBody: string): boolean {
  const secret = process.env.VOUCHERIFY_WEBHOOK_SECRET
  
  const skipSignature = process.env.SKIP_WEBHOOK_SIGNATURE !== 'false'
  if (skipSignature || !secret) {
    console.log('[v0] Skipping signature verification (SKIP_WEBHOOK_SIGNATURE is not "false" or no secret configured)')
    return true
  }
  
  // Get signature from header (Voucherify uses x-voucherify-signature)
  const receivedSignature = req.headers.get('x-voucherify-signature')
  
  console.log('[v0] Signature verification:')
  console.log('[v0] - Header present:', !!receivedSignature)
  console.log('[v0] - Secret configured:', !!secret)
  
  if (!receivedSignature) {
    console.error('[v0] Missing x-voucherify-signature header')
    console.log('[v0] Available headers:', Object.fromEntries(req.headers.entries()))
    return false
  }
  
  // Verify signature using HMAC-SHA256 (exactly as per Voucherify docs)
  const computedSignature = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')
  
  console.log('[v0] - Computed signature:', computedSignature.substring(0, 20) + '...')
  console.log('[v0] - Received signature:', receivedSignature.substring(0, 20) + '...')
  console.log('[v0] - Signatures match:', computedSignature === receivedSignature)
  
  return computedSignature === receivedSignature
}

function makeObjectIdFromEmail(email: string) {
  const objectSuffix = String(email || '').replace(/[^\w.-]/g, '_')
  const objectPostFix = process.env.GOOGLE_WALLET_LOYALTY_CARD_OBJECT_POSTFIX
  return `${issuerId}.${objectSuffix}.${objectPostFix}`
}

async function patchGoogleWalletPoints(objectId: string, newPoints: string) {
  console.log('[v0] Starting Google Wallet patch...')
  console.log('[v0] Object ID:', objectId)
  console.log('[v0] New points:', newPoints)
  
  let accessToken
  try {
    accessToken = await getAccessToken()
  } catch (err: any) {
    console.error('[v0] Failed to get access token for patch:', err.message)
    throw err
  }
  
  const url = `${baseUrl}/genericObject/${encodeURIComponent(objectId)}?updateMask=textModulesData`
  const payload = {
    id: objectId,
    textModulesData: [
      { id: 'points', header: 'POINTS', body: String(newPoints) }
    ]
  }
  
  console.log('[v0] Patching URL:', url)
  console.log('[v0] Payload:', JSON.stringify(payload))
  
  let response
  try {
    response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    })
    console.log('[v0] Patch fetch completed, status:', response.status)
  } catch (err: any) {
    console.error('[v0] Patch fetch failed:', err.message)
    console.error('[v0] Error cause:', err.cause)
    throw new Error(`Google Wallet patch network error: ${err.message}`)
  }

  if (!response.ok) {
    const errorText = await response.text()
    console.error('[v0] Google Wallet PATCH failed:', response.status, errorText)
    throw new Error(`Failed to patch wallet object: ${response.statusText}`)
  }

  const result = await response.json()
  console.log('[v0] Patch successful')
  return result
}

export async function POST(req: NextRequest) {
  console.log('[v0] ===== Webhook POST received =====')
  console.log('[v0] URL:', req.url)
  console.log('[v0] Content-Type:', req.headers.get('content-type'))
  
  try {
    // Read raw body for signature verification
    const rawBody = await req.text()
    console.log('[v0] Raw body length:', rawBody.length)
    console.log('[v0] Raw body (first 200 chars):', rawBody.substring(0, 200))
    
    // Verify signature
    if (!verifyVoucherifySignature(req, rawBody)) {
      console.error('[v0] Signature verification failed - returning 401')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
    
    console.log('[v0] Signature verified successfully')

    // Parse payload
    const payload = JSON.parse(rawBody)
    console.log('[v0] Webhook event:', payload.type)
    console.log('[v0] Payload structure:', {
      id: payload.id,
      type: payload.type,
      created_at: payload.created_at,
      hasData: !!payload.data
    })

    setImmediate(async () => {
      try {
        // Extract customer email from various possible locations in payload
        const customerEmail =
          payload.data?.holder?.email ??
          payload.data?.holder?.source_id ??
          payload.data?.customer?.email ??
          payload.data?.customer?.source_id ??
          payload.customer?.email ??
          payload.customer?.source_id ??
          ''

        // Extract points balance from various possible locations
        const newPoints =
          payload.data?.transaction?.details?.balance?.balance ??
          payload.data?.loyalty_card?.balance ??
          payload.data?.voucher?.loyalty_card?.balance ??
          payload.loyalty_card?.balance ??
          null

        console.log('[v0] Extracted from webhook:', { customerEmail, newPoints })

        if (!customerEmail || newPoints == null) {
          console.warn('[v0] Missing required fields - skipping Google Wallet update')
          return
        }

        // Update Google Wallet pass
        const objectId = makeObjectIdFromEmail(customerEmail)
        console.log('[v0] Updating Google Wallet object:', objectId)
        
        await patchGoogleWalletPoints(objectId, String(newPoints))
        console.log('[v0] Successfully updated wallet pass with', newPoints, 'points')
      } catch (err: any) {
        console.error('[v0] Error processing webhook:', err?.message)
        console.error('[v0] Stack:', err?.stack)
      }
    })

    // Return 200 immediately (Voucherify requirement)
    return NextResponse.json({ received: true }, { status: 200 })
  } catch (error: any) {
    console.error('[v0] Webhook processing error:', error?.message)
    return NextResponse.json({ error: error?.message || 'Internal error' }, { status: 500 })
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
