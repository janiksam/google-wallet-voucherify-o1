import { NextRequest, NextResponse } from 'next/server'
import { GoogleAuth } from 'google-auth-library'
import crypto from 'crypto'

const envClientEmail = process.env.GOOGLE_APPLICATION_CLIENT_EMAIL
const envPrivateKeyRaw = process.env.GOOGLE_APPLICATION_PRIVATE_KEY
const envPrivateKey = envPrivateKeyRaw ? envPrivateKeyRaw.replace(/\\n/g, '\n') : undefined

const issuerId = process.env.ISSUER_ID
const baseUrl = process.env.GOOGLE_WALLET_API_URL || 'https://walletobjects.googleapis.com/walletobjects/v1'
const scopes = process.env.GOOGLE_WALLET_API_SCOPES || 'https://www.googleapis.com/auth/wallet_object.issuer'

const httpClient = new GoogleAuth({
  credentials: {
    client_email: envClientEmail!,
    private_key: envPrivateKey!
  },
  scopes: scopes
})

function verifyVoucherifySignature(req: NextRequest, rawBody: string) {
  const secret = process.env.VOUCHERIFY_WEBHOOK_SECRET
  if (!secret) {
    console.warn('VOUCHERIFY_WEBHOOK_SECRET not set — skipping signature verification')
    return true
  }
  
  const sigHeader = (req.headers.get('x-voucherify-signature') || req.headers.get('x-voucherify-signature-sha256') || '').toString()
  if (!sigHeader) return false
  
  const hmac = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  try {
    return crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(sigHeader))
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
  const url = `${baseUrl}/genericObject/${encodeURIComponent(objectId)}?updateMask=textModulesData`
  const payload = {
    id: objectId,
    textModulesData: [
      { id: 'points', header: 'POINTS', body: String(newPoints) }
    ]
  }
  return httpClient.request({ url, method: 'PATCH', data: payload })
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text()
    
    // Verify signature
    if (!verifyVoucherifySignature(req, rawBody)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    // Quick acknowledgment
    const payload = JSON.parse(rawBody)

    // Process async
    ;(async () => {
      try {
        const customerEmail =
          payload.data?.holder?.email ??
          payload.data?.holder?.source_id ??
          ''

        const newPoints =
          payload.data?.transaction?.details?.balance?.balance ??
          payload.data?.voucher?.loyalty_card?.balance ??
          null

        if (!customerEmail || newPoints == null) {
          console.warn('Webhook missing required fields', { customerEmail, newPoints })
          return
        }

        const objectId = makeObjectIdFromEmail(customerEmail)
        await patchGoogleWalletPoints(objectId, newPoints)
        console.log(`Patched ${objectId} with points=${newPoints}`)
      } catch (err: any) {
        console.error('Error processing Voucherify webhook:', err?.message)
      }
    })()

    return NextResponse.json({ status: 'ok' })
  } catch (error: any) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
