import { getAuthenticatedMerchant } from '@/lib/merchant'
import { db, cashiers } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { createCashier, deleteCashier } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Trash2, ScanLine } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ScannerPage() {
  const merchant = await getAuthenticatedMerchant()

  const cashiersList = await db
    .select()
    .from(cashiers)
    .where(eq(cashiers.merchantId, merchant.id))

  const baseUrl = process.env.NEXT_PUBLIC_DASHBOARD_URL ?? 'http://localhost:3000'

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold">Scanner caissier</h1>
      <p className="-mt-4 text-sm text-zinc-400">
        Partagez ce lien avec vos caissiers. Ils n&apos;ont pas besoin de compte.
      </p>

      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-white">Vos caissiers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {cashiersList.map((cashier) => {
            const scanUrl = `${baseUrl}/scan/${cashier.scannerToken}`
            return (
              <div
                key={cashier.id}
                className="flex items-center justify-between rounded-lg bg-zinc-800 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-white">{cashier.name}</p>
                  <p className="mt-1 max-w-xs truncate font-mono text-xs text-zinc-500">
                    {scanUrl}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={scanUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-400 hover:text-white"
                  >
                    <ScanLine className="h-4 w-4" />
                  </a>
                  <form action={deleteCashier.bind(null, cashier.id)}>
                    <button type="submit" className="text-zinc-500 hover:text-red-400">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </div>
            )
          })}

          <form action={createCashier} className="flex gap-3 border-t border-zinc-800 pt-4">
            <Input
              name="name"
              placeholder="Nom du caissier (ex: Marie)"
              className="flex-1 border-zinc-700 bg-zinc-800 text-white"
              required
            />
            <Button type="submit" variant="outline" className="border-zinc-700 text-white">
              Ajouter
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
