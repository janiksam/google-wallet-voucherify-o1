import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'

const envClientEmail = process.env.GOOGLE_APPLICATION_CLIENT_EMAIL
const envPrivateKeyRaw = process.env.GOOGLE_APPLICATION_PRIVATE_KEY

function formatPrivateKey(rawKey: string | undefined): string | undefined {
  if (!rawKey) return undefined
  
  // First, replace escaped newlines with actual newlines
  let formatted = rawKey.replace(/\\n/g, '\n')
  
  // Remove any carriage returns
  formatted = formatted.replace(/\\r/g, '')
  
  // If the key doesn't have proper newlines, try to add them
  if (!formatted.includes('\n')) {
    // Key might be one long string - need to reconstruct it
    formatted = formatted
      .replace('-----BEGIN PRIVATE KEY-----', '-----BEGIN PRIVATE KEY-----\n')
      .replace('-----END PRIVATE KEY-----', '\n-----END PRIVATE KEY-----')
  }
  
  // Clean up any extra whitespace but preserve the structure
  const lines = formatted.split('\n').map(line => line.trim()).filter(line => line.length > 0)
  formatted = lines.join('\n')
  
  // Ensure it starts and ends correctly
  if (!formatted.startsWith('-----BEGIN')) {
    console.error('[v0] Private key does not start with -----BEGIN')
    return undefined
  }
  
  if (!formatted.endsWith('-----')) {
    console.error('[v0] Private key does not end with -----')
    return undefined
  }
  
  return formatted
}

const envPrivateKey = formatPrivateKey(envPrivateKeyRaw)

const issuerId = process.env.ISSUER_ID
const loyaltyClassId = process.env.GOOGLE_WALLET_LOYALTY_CARD_CLASS_ID
const classId = `${issuerId}.${loyaltyClassId}`

console.log('[v0] Environment check:', {
  hasClientEmail: !!envClientEmail,
  hasPrivateKey: !!envPrivateKey,
  privateKeyLength: envPrivateKeyRaw?.length,
  privateKeyFormattedLength: envPrivateKey?.length,
  privateKeyStartsCorrectly: envPrivateKey?.startsWith('-----BEGIN'),
  privateKeyEndsCorrectly: envPrivateKey?.endsWith('-----'),
  hasIssuerId: !!issuerId,
  hasLoyaltyClassId: !!loyaltyClassId,
  hasVoucherifyUrl: !!process.env.VOUCHERIFY_API_URL,
  hasVoucherifyAppId: !!process.env.VOUCHERIFY_APPLICATION_ID,
  hasVoucherifySecret: !!process.env.VOUCHERIFY_SECRET_KEY,
  hasLoyaltyProgramId: !!process.env.LOYALTY_PROGRAM_ID
})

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
    console.log('[v0] Fetching Voucherify data for customer:', customerId)
    const requests = [fetch(`${base}${customerPath}`, { headers })]
    if (membersPath) requests.push(fetch(`${base}${membersPath}`, { headers }))

    const [customerResp, membersResp] = await Promise.all(requests)
    
    console.log('[v0] Voucherify customer response status:', customerResp.status)
    if (membersResp) console.log('[v0] Voucherify members response status:', membersResp.status)
    
    if (!customerResp.ok) {
      const errorText = await customerResp.text()
      console.error('[v0] Voucherify customer API error:', errorText)
      throw new Error(`Voucherify customer API returned ${customerResp.status}`)
    }

    const d = await customerResp.json()
    const m = membersResp ? await membersResp.json() : {}

    console.log('[v0] Voucherify data retrieved:', {
      hasCustomerData: !!d,
      customerName: d.name,
      hasMembersData: !!m,
      vouchersCount: Array.isArray(m.vouchers) ? m.vouchers.length : 0
    })

    const name = d.name ?? customerId ?? ''
    const points = (process.env.LOYALTY_PROGRAM_NAME && d.loyalty?.campaigns?.[process.env.LOYALTY_PROGRAM_NAME]?.points) ?? 0
    const loyaltyCode = (Array.isArray(m.vouchers) && m.vouchers[0] && m.vouchers[0].code) ? String(m.vouchers[0].code) : ''

    return { name: String(name), points: String(points), loyaltyCode }
  } catch (err: any) {
    console.error(`[v0] Voucherify request failed for customer ${customerId}:`, err?.message)
    throw err // Re-throw to propagate error to main handler
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email } = body

    console.log('[v0] Received wallet pass request for email:', email)

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    if (!envClientEmail || !envPrivateKey || !issuerId || !loyaltyClassId) {
      console.log('[v0] Google Wallet credentials not fully configured - showing demo mode')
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
    console.log('[v0] Fetching Voucherify data...')
    const voucherData = await fetchVoucherifyData(email)
    console.log('[v0] Voucherify data fetched:', voucherData)

    if (!voucherData.loyaltyCode) {
      console.error('[v0] No loyalty code found for customer')
      return NextResponse.json({ 
        error: 'No loyalty card found for this customer',
        details: 'Customer does not have a loyalty card in the system'
      }, { status: 404 })
    }

    // Create object ID
    const objectSuffix = email.replace(/[^\w.-]/g, '_')
    const objectPostFix = process.env.GOOGLE_WALLET_LOYALTY_CARD_OBJECT_POSTFIX
    const objectId = `${issuerId}.${objectSuffix}.${objectPostFix}`

    console.log('[v0] Creating Google Wallet object with ID:', objectId)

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

    console.log('[v0] Signing JWT token...')
    console.log('[v0] Private key validation:', {
      length: envPrivateKey.length,
      hasBeginMarker: envPrivateKey.includes('-----BEGIN'),
      hasEndMarker: envPrivateKey.includes('-----END'),
      startsWithDashes: envPrivateKey.startsWith('-----'),
      endsWithDashes: envPrivateKey.endsWith('-----'),
      lineCount: envPrivateKey.split('\n').length,
      firstLine: envPrivateKey.split('\n')[0],
      lastLine: envPrivateKey.split('\n').slice(-1)[0],
      // Show first 100 and last 100 chars for debugging
      keyPreview: {
        start: envPrivateKey.substring(0, 100),
        end: envPrivateKey.substring(envPrivateKey.length - 100)
      }
    })
    
    if (!envPrivateKey.includes('-----BEGIN') || !envPrivateKey.includes('-----END')) {
      console.error('[v0] Private key format appears invalid - missing BEGIN/END markers')
      return NextResponse.json({ 
        error: 'Invalid private key format',
        details: 'Private key must contain -----BEGIN PRIVATE KEY----- and -----END PRIVATE KEY----- markers',
        hint: 'In Vercel environment variables, paste the complete private key from your Google Service Account JSON file'
      }, { status: 500 })
    }
    
    let token: string
    try {
      token = jwt.sign(claims, envPrivateKey, { algorithm: 'RS256' })
      console.log('[v0] JWT token signed successfully, length:', token.length)
    } catch (jwtError: any) {
      console.error('[v0] JWT signing error:', jwtError.message)
      console.error('[v0] JWT error details:', {
        errorName: jwtError.name,
        errorMessage: jwtError.message,
        keyLength: envPrivateKey.length,
        keyLines: envPrivateKey.split('\n').length,
        // Show what the key looks like (safe preview)
        keyStructure: envPrivateKey.split('\n').map((line, i) => 
          i === 0 || i === envPrivateKey.split('\n').length - 1 
            ? line 
            : `Line ${i + 1}: ${line.length} chars`
        )
      })
      return NextResponse.json({ 
        error: 'Failed to sign JWT token',
        details: jwtError.message,
        hint: 'Private key format issue. Copy the private_key value directly from your Google Service Account JSON file (including quotes), then paste into Vercel environment variables.'
      }, { status: 500 })
    }

    const saveUrl = `https://pay.google.com/gp/v/save/${token}`
    console.log('[v0] Wallet pass created successfully')

    return NextResponse.json({ 
      saveUrl,
      voucherData 
    })
  } catch (error: any) {
    console.error('[v0] Error creating wallet pass:', error)
    console.error('[v0] Error stack:', error.stack)
    return NextResponse.json({ 
      error: 'Failed to create wallet pass',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 })
  }
}
