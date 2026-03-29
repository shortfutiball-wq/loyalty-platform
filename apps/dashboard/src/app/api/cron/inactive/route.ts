import { db, cards, programs, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { sendToCards } from '@/lib/webpush-internal'
import { NextResponse } from 'next/server'

function verifyCronSecret(req: Request): boolean {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '')
  return secret === process.env.CRON_SECRET
}

export async function GET(req: Request) {
  if (!verifyCronSecret(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const cutoff30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

  const activePrograms = await db
    .select({ id: programs.id, merchantId: programs.merchantId })
    .from(programs)

  let totalSent = 0

  for (const program of activePrograms) {
    const programCards = await db
      .select()
      .from(cards)
      .where(eq(cards.programId, program.id))

    const inactiveWithPush = programCards.filter(
      (c) =>
        c.pushSubscription &&
        (!c.lastVisitAt || c.lastVisitAt < cutoff30)
    )

    if (inactiveWithPush.length > 0) {
      const merchant = await db
        .select()
        .from(merchants)
        .where(eq(merchants.id, program.merchantId))
        .then((r) => r[0])

      const result = await sendToCards(inactiveWithPush, {
        title: `${merchant.name} vous manque !`,
        body: 'Vos points fidélité vous attendent. Revenez nous voir !',
      })
      totalSent += result.sent
    }
  }

  return NextResponse.json({ sent: totalSent })
}
