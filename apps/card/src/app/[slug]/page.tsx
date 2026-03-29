import { notFound } from 'next/navigation'
import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function CardPage({ params }: Props) {
  const { slug } = await params

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.slug, slug))
    .then((r) => r[0])

  if (!merchant) notFound()

  if (merchant.status === 'suspended') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-900 p-8">
        <p className="text-center text-white/60">
          Ce programme de fidélité est temporairement indisponible.
        </p>
      </div>
    )
  }

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center p-8"
      style={{ backgroundColor: merchant.primaryColor }}
    >
      <h1 className="text-2xl font-bold text-white">{merchant.name}</h1>
      <p className="mt-2 text-white/70">Programme de fidélité</p>
      <p className="mt-8 text-sm text-white/50">Inscription en cours de développement…</p>
    </main>
  )
}
