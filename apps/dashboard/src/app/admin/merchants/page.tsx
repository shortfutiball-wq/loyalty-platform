import { db, merchants } from '@loyalty/db'
import { desc } from 'drizzle-orm'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

const statusColor = {
  trial: 'bg-yellow-500/20 text-yellow-400',
  active: 'bg-green-500/20 text-green-400',
  suspended: 'bg-red-500/20 text-red-400',
}

export default async function AdminMerchantsPage() {
  const allMerchants = await db
    .select()
    .from(merchants)
    .orderBy(desc(merchants.createdAt))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Marchands</h1>
        <span className="text-sm text-zinc-400">{allMerchants.length} total</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800">
        <table className="w-full text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Nom</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Slug</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Statut</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Inscrit le</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {allMerchants.map((m) => (
              <tr key={m.id} className="bg-zinc-950 hover:bg-zinc-900/50">
                <td className="px-4 py-3 font-medium text-white">{m.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-400">{m.slug}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${statusColor[m.status]}`}
                  >
                    {m.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-400">
                  {new Date(m.createdAt).toLocaleDateString('fr-FR')}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/merchants/${m.id}`}
                    className="text-xs text-zinc-400 underline hover:text-white"
                  >
                    Gérer
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
