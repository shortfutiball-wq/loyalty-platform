'use server'

import { db, cashiers, cards, programs, transactions, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'

export type ScanResult =
  | { ok: true; cardId: string; programType: string; pointsBalance: number; stampsCount: number; stampsRequired: number | null; pointsPerVisit: number | null; merchantName: string }
  | { ok: false; error: string }

export type ActionResult = { ok: true; message: string } | { ok: false; error: string }

export async function getCashierByToken(token: string) {
  return db
    .select()
    .from(cashiers)
    .where(eq(cashiers.scannerToken, token))
    .then((r) => r[0] ?? null)
}

export async function getCardByQrToken(qrToken: string, cashierToken: string): Promise<ScanResult> {
  const cashier = await getCashierByToken(cashierToken)
  if (!cashier) return { ok: false, error: 'Scanner invalide' }

  const card = await db
    .select()
    .from(cards)
    .where(eq(cards.qrToken, qrToken))
    .then((r) => r[0])

  if (!card) return { ok: false, error: 'QR code invalide' }

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.id, card.programId))
    .then((r) => r[0])

  if (!program) return { ok: false, error: 'Programme introuvable' }

  // Verify the card belongs to this cashier's merchant
  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.id, cashier.merchantId))
    .then((r) => r[0])

  if (!merchant || program.merchantId !== cashier.merchantId) {
    return { ok: false, error: 'Cette carte n\'appartient pas à ce commerce' }
  }

  return {
    ok: true,
    cardId: card.id,
    programType: program.type,
    pointsBalance: card.pointsBalance,
    stampsCount: card.stampsCount,
    stampsRequired: program.stampsRequired,
    pointsPerVisit: program.pointsPerVisit,
    merchantName: merchant.name,
  }
}

export async function creditPoints(cardId: string, cashierToken: string): Promise<ActionResult> {
  const cashier = await getCashierByToken(cashierToken)
  if (!cashier) return { ok: false, error: 'Scanner invalide' }

  const card = await db
    .select()
    .from(cards)
    .where(eq(cards.id, cardId))
    .then((r) => r[0])

  if (!card) return { ok: false, error: 'Carte introuvable' }

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.id, card.programId))
    .then((r) => r[0])

  if (!program || program.merchantId !== cashier.merchantId) {
    return { ok: false, error: 'Accès non autorisé' }
  }

  if (program.type === 'stamps') {
    await db
      .update(cards)
      .set({ stampsCount: card.stampsCount + 1, lastVisitAt: new Date() })
      .where(eq(cards.id, cardId))

    await db.insert(transactions).values({
      cardId,
      cashierId: cashier.id,
      type: 'earn',
      pointsDelta: 1,
      note: 'Tampon ajouté',
    })

    return { ok: true, message: `Tampon ajouté ! (${card.stampsCount + 1}/${program.stampsRequired ?? 10})` }
  } else {
    const pts = program.pointsPerVisit ?? 10
    await db
      .update(cards)
      .set({ pointsBalance: card.pointsBalance + pts, lastVisitAt: new Date() })
      .where(eq(cards.id, cardId))

    await db.insert(transactions).values({
      cardId,
      cashierId: cashier.id,
      type: 'earn',
      pointsDelta: pts,
      note: 'Points visite',
    })

    return { ok: true, message: `+${pts} points ! (Total: ${card.pointsBalance + pts})` }
  }
}

export async function redeemReward(cardId: string, cashierToken: string): Promise<ActionResult> {
  const cashier = await getCashierByToken(cashierToken)
  if (!cashier) return { ok: false, error: 'Scanner invalide' }

  const card = await db
    .select()
    .from(cards)
    .where(eq(cards.id, cardId))
    .then((r) => r[0])

  if (!card) return { ok: false, error: 'Carte introuvable' }

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.id, card.programId))
    .then((r) => r[0])

  if (!program || program.merchantId !== cashier.merchantId) {
    return { ok: false, error: 'Accès non autorisé' }
  }

  if (program.type === 'stamps') {
    const required = program.stampsRequired ?? 10
    if (card.stampsCount < required) {
      return { ok: false, error: `Pas assez de tampons (${card.stampsCount}/${required})` }
    }

    const newQrToken = crypto.randomUUID()
    await db
      .update(cards)
      .set({ stampsCount: card.stampsCount - required, qrToken: newQrToken, lastVisitAt: new Date() })
      .where(eq(cards.id, cardId))

    await db.insert(transactions).values({
      cardId,
      cashierId: cashier.id,
      type: 'redeem',
      pointsDelta: -required,
      note: 'Récompense tampons encaissée',
    })

    return { ok: true, message: 'Récompense validée ! Carte remise à zéro.' }
  } else {
    // For points programs, redeem the minimum reward threshold
    if (card.pointsBalance <= 0) {
      return { ok: false, error: 'Solde de points insuffisant' }
    }

    const newQrToken = crypto.randomUUID()
    await db
      .update(cards)
      .set({ pointsBalance: 0, qrToken: newQrToken, lastVisitAt: new Date() })
      .where(eq(cards.id, cardId))

    await db.insert(transactions).values({
      cardId,
      cashierId: cashier.id,
      type: 'redeem',
      pointsDelta: -card.pointsBalance,
      note: 'Récompense points encaissée',
    })

    return { ok: true, message: `Récompense validée ! ${card.pointsBalance} points utilisés.` }
  }
}
