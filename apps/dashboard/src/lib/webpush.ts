import { db, cards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { sendToCards, type PushPayload } from './webpush-internal'

export type { PushPayload }

export async function sendToAll(
  programId: string,
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  const programCards = await db
    .select()
    .from(cards)
    .where(eq(cards.programId, programId))
  return sendToCards(programCards, payload)
}

export async function sendToInactive(
  programId: string,
  days: number,
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  const programCards = await db
    .select()
    .from(cards)
    .where(eq(cards.programId, programId))
  const inactive = programCards.filter(
    (c) => !c.lastVisitAt || c.lastVisitAt < cutoff
  )
  return sendToCards(inactive, payload)
}
