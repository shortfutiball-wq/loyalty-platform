import { db, cards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const cookieStore = await cookies()
  const cardId = cookieStore.get('card_id')?.value
  if (!cardId) return NextResponse.json({ error: 'Non identifié' }, { status: 401 })

  const { subscription } = await req.json()
  if (!subscription) return NextResponse.json({ error: 'Subscription manquante' }, { status: 400 })

  await db
    .update(cards)
    .set({ pushSubscription: JSON.stringify(subscription) })
    .where(eq(cards.id, cardId))

  return NextResponse.json({ ok: true })
}
