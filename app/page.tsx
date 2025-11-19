import { ClientPage } from '@/components/client-page'

export default function Page() {
  const defaultEmail = process.env.CUSTOMER_EMAIL || 'samuel.janik@voucherify.io'

  return (
    <ClientPage defaultEmail={defaultEmail} />
  )
}
