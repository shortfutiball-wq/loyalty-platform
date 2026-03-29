'use client'

export const dynamic = 'force-dynamic'

import { useActionState } from 'react'
import { sendNotification } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export default function NotificationsPage() {
  const [state, action, pending] = useActionState(sendNotification, undefined)

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold">Notifications</h1>

      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-white">Envoyer une notification push</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={action} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-zinc-400">Titre</Label>
              <Input
                name="title"
                placeholder="Ex: Offre spéciale ce week-end !"
                className="border-zinc-700 bg-zinc-800 text-white"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Message</Label>
              <Textarea
                name="body"
                placeholder="Ex: -20% sur tous les menus samedi."
                className="resize-none border-zinc-700 bg-zinc-800 text-white"
                rows={3}
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Segmentation</Label>
              <select
                name="segment"
                className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-white"
              >
                <option value="all">Tous les clients</option>
                <option value="inactive">Clients inactifs</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Inactifs depuis (jours)</Label>
              <Input
                name="inactiveDays"
                type="number"
                defaultValue={30}
                className="border-zinc-700 bg-zinc-800 text-white"
              />
            </div>

            {state?.result && (
              <p className="text-sm text-green-400">{state.result}</p>
            )}
            {state?.error && (
              <p className="text-sm text-red-400">{state.error}</p>
            )}

            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Envoi…' : 'Envoyer maintenant'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
