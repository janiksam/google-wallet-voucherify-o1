# Google Wallet + Voucherify Integration Guide

This application integrates the McDonald's loyalty app front-end with Google Wallet and Voucherify backend services.

## Architecture Overview

### Front-End Components
- **RewardsScreen** (`components/rewards-screen.tsx`) - Main rewards interface with points display and QR code trigger
- **LoyaltyCardScreen** (`components/loyalty-card-screen.tsx`) - Transaction history and loyalty card details
- **QRCodeModal** (`components/qr-code-modal.tsx`) - Modal displaying QR code and "Add to Google Wallet" button

### Backend API Routes
- **POST /api/create-wallet-pass** - Creates Google Wallet pass with Voucherify data
- **POST /api/voucherify-webhook** - Webhook endpoint to update points in real-time

## Environment Variables Required

The following environment variables must be configured in your Vercel project:

### Voucherify Configuration
\`\`\`
VOUCHERIFY_API_URL=https://api.voucherify.io
VOUCHERIFY_APPLICATION_ID=your_app_id
VOUCHERIFY_SECRET_KEY=your_secret_key
LOYALTY_PROGRAM_ID=your_campaign_id
LOYALTY_PROGRAM_NAME=your_program_name
VOUCHERIFY_WEBHOOK_SECRET=your_webhook_secret
\`\`\`

### Google Wallet Configuration
\`\`\`
ISSUER_ID=your_issuer_id
GOOGLE_WALLET_LOYALTY_CARD_CLASS_ID=your_class_id
GOOGLE_WALLET_CARD_TITLE=MiMcDonald's
GOOGLE_WALLET_HEX_BACKGROUND_COLOR=#fcba03
GOOGLE_WALLET_LOGO_IMAGE_URI=https://your-logo-url.png
GOOGLE_WALLET_HERO_IMAGE_URI=https://your-hero-url.png
GOOGLE_WALLET_MAIN_IMAGE_URI=https://your-main-url.png
GOOGLE_WALLET_OFFICIAL_SITE=https://mcdonalds.com
GOOGLE_WALLET_LOCATION=https://maps.app.goo.gl/your-location
GOOGLE_WALLET_PHONE_NUMBER=tel:+1234567890
GOOGLE_WALLET_EMAIL=mailto:support@mcdonalds.com
GOOGLE_WALLET_LOYALTY_CARD_OBJECT_POSTFIX=loyalty_v1
GOOGLE_WALLET_API_URL=https://walletobjects.googleapis.com/walletobjects/v1
GOOGLE_WALLET_API_SCOPES=https://www.googleapis.com/auth/wallet_object.issuer
\`\`\`

### Google Service Account Credentials
\`\`\`
GOOGLE_APPLICATION_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_APPLICATION_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
\`\`\`

## How It Works

### 1. User Opens QR Code Modal
- User taps the QR code card in the Rewards screen
- Modal displays drive-thru code and QR code
- "Add to Google Wallet" button is available

### 2. Creating Google Wallet Pass
When user clicks "Add to Google Wallet":
1. Front-end calls `/api/create-wallet-pass` with user email
2. API fetches customer data from Voucherify (name, points, loyalty code)
3. API creates/verifies Google Wallet class exists
4. API generates Google Wallet object with customer data
5. API signs JWT token and returns save URL
6. Browser opens Google Wallet save URL in new tab

### 3. Real-Time Points Updates
When points change in Voucherify:
1. Voucherify sends webhook to `/api/voucherify-webhook`
2. Webhook verifies HMAC signature
3. Extracts customer email and new points balance
4. Patches Google Wallet pass with updated points
5. User sees updated points in Google Wallet automatically

## Webhook Setup in Voucherify

Configure a webhook in Voucherify dashboard:
- **URL**: `https://your-domain.vercel.app/api/voucherify-webhook`
- **Events**: Loyalty card transactions, points updates
- **Secret**: Set `VOUCHERIFY_WEBHOOK_SECRET` to match

## Security Features

- **HMAC Signature Verification**: Webhooks verify Voucherify signature
- **JWT Signing**: Google Wallet passes signed with service account private key
- **Environment Variables**: All sensitive data stored in env vars
- **HTTPS Only**: All API communication over HTTPS

## Testing

### Local Testing
1. Set all environment variables in `.env.local`
2. Run `npm run dev`
3. Open `http://localhost:3000`
4. Click QR code to test wallet pass creation

### Webhook Testing
Use ngrok or similar to expose local server:
\`\`\`bash
ngrok http 3000
\`\`\`
Then configure Voucherify webhook with ngrok URL.

## Production Deployment

1. Deploy to Vercel
2. Add all environment variables in Vercel project settings
3. Update Voucherify webhook URL to production domain
4. Test wallet pass creation and webhook updates

## Troubleshooting

### Pass Creation Fails
- Check Google service account credentials are correct
- Verify ISSUER_ID and class ID match Google Wallet setup
- Check Voucherify API credentials and customer exists

### Webhook Not Working
- Verify VOUCHERIFY_WEBHOOK_SECRET matches dashboard
- Check webhook URL is accessible from internet
- Review webhook payload structure matches code expectations

### Points Not Updating
- Confirm webhook is receiving events
- Check customer email matches between systems
- Verify Google Wallet object ID construction is consistent
