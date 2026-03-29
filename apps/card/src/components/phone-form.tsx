'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { submitPhone } from '@/app/[slug]/actions'

interface Props {
  slug: string
  primaryColor: string
  merchantName: string
}

export function PhoneForm({ slug, primaryColor, merchantName }: Props) {
  const boundAction = submitPhone.bind(null, slug)
  const [state, action, pending] = useActionState(boundAction, undefined)

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">{merchantName}</h1>
          <p className="mt-2 text-sm text-white/70">
            Entrez votre numéro pour accéder à votre carte de fidélité
          </p>
        </div>

        <form action={action} className="space-y-4">
          <Input
            name="phone"
            type="tel"
            placeholder="06 12 34 56 78"
            className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
            required
          />

          {state?.error && (
            <p className="text-sm text-red-400">{state.error}</p>
          )}

          <Button
            type="submit"
            disabled={pending}
            className="w-full font-semibold"
            style={{ backgroundColor: primaryColor }}
          >
            {pending ? 'Envoi…' : 'Recevoir le code SMS'}
          </Button>
        </form>
      </div>
    </div>
  )
}
