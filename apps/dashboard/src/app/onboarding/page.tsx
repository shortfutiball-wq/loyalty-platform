'use client'

export const dynamic = 'force-dynamic'

import { useActionState } from 'react'
import { createMerchant } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function OnboardingPage() {
  const [state, action, pending] = useActionState(createMerchant, undefined)

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-8">
      <Card className="w-full max-w-md border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-xl text-white">
            Configurer votre restaurant
          </CardTitle>
          <p className="text-sm text-zinc-400">
            14 jours d&apos;essai gratuit, sans engagement.
          </p>
        </CardHeader>
        <CardContent>
          <form action={action} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-zinc-400">Nom du restaurant</Label>
              <Input
                name="name"
                placeholder="Burger du Coin"
                className="border-zinc-700 bg-zinc-800 text-white"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Identifiant unique (slug)</Label>
              <Input
                name="slug"
                placeholder="burger-du-coin"
                className="border-zinc-700 bg-zinc-800 font-mono text-white"
                required
              />
              <p className="text-xs text-zinc-500">
                Votre carte sera accessible sur :{' '}
                <span className="text-zinc-300">card.fidelitepro.com/burger-du-coin</span>
              </p>
            </div>

            {state?.error && (
              <p className="text-sm text-red-400">{state.error}</p>
            )}

            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Création…' : 'Créer mon programme'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
