import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'

// Load credentials from environment variables
const envClientEmail = process.env.GOOGLE_APPLICATION_CLIENT_EMAIL
const envPrivateKeyRaw = process.env.GOOGLE_APPLICATION_PRIVATE_KEY
const envPrivateKey = envPrivateKeyRaw ? envPrivateKeyRaw.replace(/\\n/g, '\n') : undefined

const issuerId = process.env.ISSUER_ID
const loyaltyClassId = process.env.GOOGLE_WALLET_LOYALTY_CARD_CLASS_ID
const classId = `${issuerId}.${loyaltyClassId}`

if (!envClientEmail || !envPrivateKey) {
  console.error('Google service account credentials not found')
}

async function fetchVoucherifyData(customerId: string) {
  const base = process.env.VOUCHERIFY_API_URL || 'https://api.voucherify.io'
  const campaignId = process.env.LOYALTY_PROGRAM_ID
  const headers = {
    'X-App-Id': process.env.VOUCHERIFY_APPLICATION_ID!,
    'X-App-Token': process.env.VOUCHERIFY_SECRET_KEY!,
    'Content-Type': 'application/json',
    'X-Voucherify-Channel': 'GoogleWalletPOC'
  }

  const customerPath = `/v1/customers/${encodeURIComponent(customerId)}`
  const membersPath = campaignId
    ? `/v1/loyalties/${encodeURIComponent(campaignId)}/members?customer=${encodeURIComponent(customerId)}`
    : null

  try {
    const requests = [fetch(`${base}${customerPath}`, { headers })]
    if (membersPath) requests.push(fetch(`${base}${membersPath}`, { headers }))

    const [customerResp, membersResp] = await Promise.all(requests)
    const d = await customerResp.json()
    const m = membersResp ? await membersResp.json() : {}

    const name = d.name ?? customerId ?? ''
    const points = (process.env.LOYALTY_PROGRAM_NAME && d.loyalty?.campaigns?.[process.env.LOYALTY_PROGRAM_NAME]?.points) ?? 0
    const loyaltyCode = (Array.isArray(m.vouchers) && m.vouchers[0] && m.vouchers[0].code) ? String(m.vouchers[0].code) : ''

    return { name: String(name), points: String(points), loyaltyCode }
  } catch (err: any) {
    console.error(`Voucherify request failed for customer ${customerId}:`, err?.message)
    return { name: customerId, points: '0', loyaltyCode: '' }
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    if (!envClientEmail || !envPrivateKey || !issuerId || !loyaltyClassId) {
      console.log('[v0] Google Wallet credentials not fully configured - showing demo mode')
      // Return demo/preview mode response
      return NextResponse.json({ 
        saveUrl: 'https://pay.google.com/gp/v/save/demo',
        voucherData: {
          name: 'Demo User',
          points: '14574',
          loyaltyCode: 'DEMO123'
        },
        demoMode: true,
        message: 'Demo mode: Deploy to production with environment variables to enable real Google Wallet integration'
      })
    }

    // Fetch Voucherify data
    const voucherData = await fetchVoucherifyData(email)

    // Create object ID
    const objectSuffix = email.replace(/[^\w.-]/g, '_')
    const objectPostFix = process.env.GOOGLE_WALLET_LOYALTY_CARD_OBJECT_POSTFIX
    const objectId = `${issuerId}.${objectSuffix}.${objectPostFix}`

    const genericObject = {
      'id': objectId,
      'classId': classId,
      'genericType': 'GENERIC_TYPE_UNSPECIFIED',
      'hexBackgroundColor': process.env.GOOGLE_WALLET_HEX_BACKGROUND_COLOR || '#fcba03',
      'logo': {
        'sourceUri': {
          'uri': process.env.GOOGLE_WALLET_LOGO_IMAGE_URI
        }
      },
      'cardTitle': {
        'defaultValue': {
          'language': 'en',
          'value': process.env.GOOGLE_WALLET_CARD_TITLE || 'Loyalty Card'
        }
      },
      'subheader': {
        'defaultValue': {
          'language': 'en',
          'value': 'Card Holder'
        }
      },
      'header': {
        'defaultValue': {
          'language': 'en',
          'value': voucherData.name
        }
      },
      'barcode': {
        'type': 'QR_CODE',
        'value': voucherData.loyaltyCode,
      },
      'heroImage': {
        'sourceUri': {
          'uri': process.env.GOOGLE_WALLET_HERO_IMAGE_URI
        }
      },
      'textModulesData': [
        {
          'header': 'POINTS',
          'body': voucherData.points,
          'id': 'points'
        }
      ]
    }

    const claims = {
      iss: envClientEmail,
      aud: 'google',
      origins: [],
      typ: 'savetowallet',
      payload: {
        genericObjects: [genericObject]
      }
    }

    const token = jwt.sign(claims, envPrivateKey!, { algorithm: 'RS256' })
    const saveUrl = `https://pay.google.com/gp/v/save/${token}`

    return NextResponse.json({ 
      saveUrl,
      voucherData 
    })
  } catch (error: any) {
    console.error('Error creating wallet pass:', error)
    return NextResponse.json({ 
      error: 'Failed to create wallet pass',
      details: error.message 
    }, { status: 500 })
  }
}
