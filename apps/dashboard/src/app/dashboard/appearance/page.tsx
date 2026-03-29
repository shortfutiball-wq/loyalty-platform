import { getAuthenticatedMerchant } from '@/lib/merchant'
import { updateAppearance } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const dynamic = 'force-dynamic'

export default async function AppearancePage() {
  const merchant = await getAuthenticatedMerchant()

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold">Apparence de la carte</h1>

      <div className="grid grid-cols-2 gap-8">
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader>
            <CardTitle className="text-white">Personnalisation</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={updateAppearance} className="space-y-4">
              <div className="space-y-2">
                <Label className="text-zinc-400">Logo (PNG/JPG, max 2 Mo)</Label>
                <Input
                  name="logo"
                  type="file"
                  accept="image/*"
                  className="border-zinc-700 bg-zinc-800 text-white file:mr-3 file:rounded file:border-0 file:bg-zinc-700 file:px-3 file:py-1 file:text-white"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-400">Couleur principale</Label>
                <div className="flex items-center gap-3">
                  <input
                    name="primaryColor"
                    type="color"
                    defaultValue={merchant.primaryColor}
                    className="h-10 w-16 cursor-pointer rounded border border-zinc-700 bg-transparent"
                  />
                  <span className="text-sm text-zinc-400">{merchant.primaryColor}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-400">Couleur secondaire</Label>
                <div className="flex items-center gap-3">
                  <input
                    name="secondaryColor"
                    type="color"
                    defaultValue={merchant.secondaryColor}
                    className="h-10 w-16 cursor-pointer rounded border border-zinc-700 bg-transparent"
                  />
                  <span className="text-sm text-zinc-400">{merchant.secondaryColor}</span>
                </div>
              </div>

              <Button type="submit" className="w-full">
                Enregistrer
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-2">
          <p className="text-sm text-zinc-400">Aperçu de la carte</p>
          <div
            className="flex min-h-64 flex-col justify-between rounded-2xl p-6"
            style={{ backgroundColor: merchant.primaryColor }}
          >
            {merchant.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={merchant.logoUrl}
                alt="Logo"
                className="h-12 w-12 rounded-full object-cover"
              />
            )}
            <div>
              <p className="text-2xl font-bold" style={{ color: merchant.secondaryColor }}>
                {merchant.name}
              </p>
              <p className="mt-1 text-sm" style={{ color: merchant.secondaryColor + 'aa' }}>
                Carte de fidélité
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
