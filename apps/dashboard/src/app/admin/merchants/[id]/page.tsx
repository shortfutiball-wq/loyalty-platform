import { db, merchants, programs, cards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { suspendMerchant, reactivateMerchant } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ id: string }>
}

export default async function AdminMerchantDetailPage({ params }: Props) {
  const { id } = await params

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.id, id))
    .then((r) => r[0])

  if (!merchant) notFound()

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, id))
    .then((r) => r[0])

  const totalCustomers = program
    ? await db
        .select()
        .from(cards)
        .where(eq(cards.programId, program.id))
        .then((r) => r.length)
    : 0

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{merchant.name}</h1>
        <p className="mt-1 text-sm text-zinc-400">/{merchant.slug}</p>
      </div>

      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-white">Informations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400">Statut</span>
            <span
              className={
                merchant.status === 'active'
                  ? 'text-green-400'
                  : merchant.status === 'suspended'
                    ? 'text-red-400'
                    : 'text-yellow-400'
              }
            >
              {merchant.status}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Clients inscrits</span>
            <span className="text-white">{totalCustomers}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Inscrit le</span>
            <span className="text-white">
              {new Date(merchant.createdAt).toLocaleDateString('fr-FR')}
            </span>
          </div>
          {merchant.suspensionReason && (
            <div className="flex justify-between">
              <span className="text-zinc-400">Raison suspension</span>
              <span className="text-red-400">{merchant.suspensionReason}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-white">Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {merchant.status !== 'suspended' ? (
            <form
              action={suspendMerchant.bind(null, merchant.id)}
              className="space-y-3"
            >
              <div className="space-y-2">
                <Label className="text-zinc-400">Raison (optionnel)</Label>
                <Input
                  name="reason"
                  placeholder="Non-paiement, fraude…"
                  className="border-zinc-700 bg-zinc-800 text-white"
                />
              </div>
              <Button type="submit" variant="destructive" className="w-full">
                Suspendre ce marchand
              </Button>
            </form>
          ) : (
            <form action={reactivateMerchant.bind(null, merchant.id)}>
              <Button type="submit" className="w-full bg-green-700 hover:bg-green-600">
                Réactiver ce marchand
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
