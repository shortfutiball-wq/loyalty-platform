'use client'

import { useActionState } from 'react'
import { upsertProgram, addReward, deleteReward } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Trash2, Plus } from 'lucide-react'
import type { Program, Reward } from '@loyalty/db'

interface Props {
  program: Program | null
  rewards: Reward[]
}

export function ProgramForm({ program, rewards }: Props) {
  const [upsertState, upsertAction, upsertPending] = useActionState(upsertProgram, undefined)
  const [addState, addAction, addPending] = useActionState(addReward, undefined)

  return (
    <>
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-white">Règles de points</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={upsertAction} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-zinc-400">Type de programme</Label>
              <select
                name="type"
                defaultValue={program?.type ?? 'stamps'}
                className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-white"
              >
                <option value="stamps">Tampons (ex: 10 cafés = 1 offert)</option>
                <option value="points_visit">Points par visite</option>
                <option value="points_amount">Points par montant dépensé</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-zinc-400">Tampons requis</Label>
                <Input
                  name="stampsRequired"
                  type="number"
                  defaultValue={program?.stampsRequired ?? 10}
                  className="border-zinc-700 bg-zinc-800 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Points par visite</Label>
                <Input
                  name="pointsPerVisit"
                  type="number"
                  defaultValue={program?.pointsPerVisit ?? 10}
                  className="border-zinc-700 bg-zinc-800 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Points par euro</Label>
                <Input
                  name="pointsPerEuro"
                  type="number"
                  defaultValue={program?.pointsPerEuro ?? 1}
                  className="border-zinc-700 bg-zinc-800 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Expiration (jours)</Label>
                <Input
                  name="expiryDays"
                  type="number"
                  defaultValue={program?.expiryDays ?? 180}
                  className="border-zinc-700 bg-zinc-800 text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Message de bienvenue</Label>
              <Input
                name="welcomeMessage"
                defaultValue={program?.welcomeMessage ?? ''}
                placeholder="Bienvenue dans notre programme !"
                className="border-zinc-700 bg-zinc-800 text-white"
              />
            </div>

            {upsertState?.error && (
              <p className="text-sm text-red-400">{upsertState.error}</p>
            )}

            <Button type="submit" disabled={upsertPending} className="w-full">
              {upsertPending ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-white">Récompenses</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {rewards.map((reward) => (
            <div
              key={reward.id}
              className="flex items-center justify-between rounded-lg bg-zinc-800 px-4 py-3"
            >
              <div>
                <p className="font-medium text-white">{reward.name}</p>
                {reward.description && (
                  <p className="text-sm text-zinc-400">{reward.description}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="secondary">{reward.pointsRequired} pts</Badge>
                <form action={deleteReward.bind(null, reward.id)}>
                  <button type="submit" className="text-zinc-500 hover:text-red-400">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          ))}

          <form action={addAction} className="space-y-3 border-t border-zinc-800 pt-4">
            <p className="text-sm font-medium text-zinc-400">Ajouter une récompense</p>
            <div className="grid grid-cols-2 gap-3">
              <Input
                name="name"
                placeholder="Ex: Café offert"
                className="border-zinc-700 bg-zinc-800 text-white"
                required
              />
              <Input
                name="pointsRequired"
                type="number"
                placeholder="Points requis"
                className="border-zinc-700 bg-zinc-800 text-white"
                required
              />
            </div>
            <Input
              name="description"
              placeholder="Description (optionnel)"
              className="border-zinc-700 bg-zinc-800 text-white"
            />
            {addState?.error && (
              <p className="text-sm text-red-400">{addState.error}</p>
            )}
            <Button type="submit" disabled={addPending} variant="outline" className="border-zinc-700 text-white">
              <Plus className="mr-2 h-4 w-4" />
              {addPending ? 'Ajout…' : 'Ajouter'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </>
  )
}
