import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const base = process.env.VOUCHERIFY_API_URL || 'https://api.voucherify.io'
    const campaignId = process.env.LOYALTY_PROGRAM_ID
    const headers = {
      'X-App-Id': process.env.VOUCHERIFY_APPLICATION_ID!,
      'X-App-Token': process.env.VOUCHERIFY_SECRET_KEY!,
      'Content-Type': 'application/json',
      'X-Voucherify-Channel': 'GoogleWalletPOC'
    }

    // Fetch customer data
    const customerPath = `/v1/customers/${encodeURIComponent(email)}`
    const customerResp = await fetch(`${base}${customerPath}`, { headers })
    
    if (!customerResp.ok) {
      throw new Error('Failed to fetch customer data from Voucherify')
    }

    const customerData = await customerResp.json()

    // Fetch loyalty card members
    let loyaltyCode = ''
    if (campaignId) {
      const membersPath = `/v1/loyalties/${encodeURIComponent(campaignId)}/members?customer=${encodeURIComponent(email)}`
      const membersResp = await fetch(`${base}${membersPath}`, { headers })
      
      if (membersResp.ok) {
        const membersData = await membersResp.json()
        if (Array.isArray(membersData.vouchers) && membersData.vouchers[0]) {
          loyaltyCode = String(membersData.vouchers[0].code)
        }
      }
    }

    // Extract customer information
    const name = customerData.name ?? email ?? 'Customer'
    const loyaltyProgramName = process.env.LOYALTY_PROGRAM_NAME
    const points = (loyaltyProgramName && customerData.loyalty?.campaigns?.[loyaltyProgramName]?.points) ?? 0

    return NextResponse.json({
      name: String(name),
      points: String(points),
      loyaltyCode,
      email
    })
  } catch (error: any) {
    console.error('Error fetching customer data:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch customer data',
      details: error.message 
    }, { status: 500 })
  }
}
