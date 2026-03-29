import { getAuthenticatedMerchant } from '@/lib/merchant'
import { AppearanceForm } from './form'

export const dynamic = 'force-dynamic'

export default async function AppearancePage() {
  const merchant = await getAuthenticatedMerchant()

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold">Apparence de la carte</h1>
      <AppearanceForm merchant={merchant} />
    </div>
  )
}
