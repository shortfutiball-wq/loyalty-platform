import { notFound } from 'next/navigation'
import { db, merchants, programs, cards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { PhoneForm } from '@/components/phone-form'
import { CardView } from '@/components/card-view'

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

  const cookieStore = await cookies()
  const cardId = cookieStore.get('card_id')?.value

  if (cardId) {
    const card = await db
      .select()
      .from(cards)
      .where(eq(cards.id, cardId))
      .then((r) => r[0])

    const program = card
      ? await db
          .select()
          .from(programs)
          .where(eq(programs.merchantId, merchant.id))
          .then((r) => r[0])
      : null

    if (card && program) {
      return <CardView card={card} merchant={merchant} program={program} slug={slug} />
    }
  }

  return (
    <div style={{ backgroundColor: merchant.primaryColor + '22', minHeight: '100vh' }}>
      <PhoneForm
        slug={slug}
        primaryColor={merchant.primaryColor}
        merchantName={merchant.name}
      />
    </div>
  )
}
