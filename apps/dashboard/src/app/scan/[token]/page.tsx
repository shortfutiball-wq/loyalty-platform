import { notFound } from 'next/navigation'
import { getCashierByToken } from './actions'
import { Scanner } from '@/components/scanner'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ token: string }>
}

export default async function ScanPage({ params }: Props) {
  const { token } = await params
  const cashier = await getCashierByToken(token)
  if (!cashier) notFound()

  return (
    <main>
      <div className="p-6 pb-0 text-center">
        <h1 className="text-xl font-bold text-white">Scanner QR</h1>
      </div>
      <Scanner cashierToken={token} cashierName={cashier.name} />
    </main>
  )
}
