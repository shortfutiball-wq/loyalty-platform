import { db, cards, programs } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ cardId: string }> }
) {
  const { cardId } = await params

  const card = await db
    .select()
    .from(cards)
    .where(eq(cards.id, cardId))
    .then((r) => r[0])

  if (!card) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.id, card.programId))
    .then((r) => r[0])

  return NextResponse.json({
    pointsBalance: card.pointsBalance,
    stampsCount: card.stampsCount,
    qrToken: card.qrToken,
    stampsRequired: program.stampsRequired,
    pointsPerVisit: program.pointsPerVisit,
    programType: program.type,
  })
}
