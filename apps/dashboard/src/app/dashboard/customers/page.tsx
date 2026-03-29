import { getAuthenticatedMerchant } from '@/lib/merchant'
import { db, cards, programs } from '@loyalty/db'
import { eq, desc } from 'drizzle-orm'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export default async function CustomersPage() {
  const merchant = await getAuthenticatedMerchant()

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchant.id))
    .then((r) => r[0])

  if (!program) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Clients</h1>
        <p className="text-zinc-400">
          Configurez d&apos;abord votre programme de fidélité.
        </p>
      </div>
    )
  }

  const customerCards = await db
    .select()
    .from(cards)
    .where(eq(cards.programId, program.id))
    .orderBy(desc(cards.lastVisitAt))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clients</h1>
        <Badge variant="secondary">{customerCards.length} inscrits</Badge>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800">
        <table className="w-full text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Client</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Solde</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Dernière visite</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Inscription</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {customerCards.map((card, i) => (
              <tr key={card.id} className="bg-zinc-950 hover:bg-zinc-900/50">
                <td className="px-4 py-3 text-white">Client #{i + 1}</td>
                <td className="px-4 py-3">
                  {program.type === 'stamps' ? (
                    <span className="text-white">{card.stampsCount} tampons</span>
                  ) : (
                    <span className="text-white">{card.pointsBalance} pts</span>
                  )}
                </td>
                <td className="px-4 py-3 text-zinc-400">
                  {card.lastVisitAt
                    ? new Date(card.lastVisitAt).toLocaleDateString('fr-FR')
                    : '—'}
                </td>
                <td className="px-4 py-3 text-zinc-400">
                  {new Date(card.createdAt).toLocaleDateString('fr-FR')}
                </td>
              </tr>
            ))}
            {customerCards.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                  Aucun client inscrit pour l&apos;instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
