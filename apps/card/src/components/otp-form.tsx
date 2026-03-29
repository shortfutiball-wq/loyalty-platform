'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { submitOtp } from '@/app/[slug]/actions'

interface Props {
  slug: string
  primaryColor: string
}

export function OtpForm({ slug, primaryColor }: Props) {
  const boundAction = submitOtp.bind(null, slug)
  const [state, action, pending] = useActionState(boundAction, undefined)

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">Code reçu par SMS</h1>
          <p className="mt-2 text-sm text-white/70">
            Entrez le code à 6 chiffres envoyé sur votre téléphone
          </p>
        </div>

        <form action={action} className="space-y-4">
          <Input
            name="code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="123456"
            className="text-center text-2xl tracking-widest bg-white/10 border-white/20 text-white placeholder:text-white/30"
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
            {pending ? 'Vérification…' : 'Valider'}
          </Button>
        </form>
      </div>
    </div>
  )
}
