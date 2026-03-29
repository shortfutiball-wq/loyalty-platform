import { db, transactions, cards, programs } from '@loyalty/db'
import { eq, and, gte, count, sql } from 'drizzle-orm'

export interface DashboardStats {
  visitsToday: number
  visitsThisWeek: number
  visitsThisMonth: number
  totalCustomers: number
  rewardsRedeemedThisMonth: number
}

export async function getDashboardStats(merchantId: string): Promise<DashboardStats> {
  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchantId))
    .then((r) => r[0])

  if (!program) {
    return {
      visitsToday: 0,
      visitsThisWeek: 0,
      visitsThisMonth: 0,
      totalCustomers: 0,
      rewardsRedeemedThisMonth: 0,
    }
  }

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfWeek = new Date(startOfToday)
  startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay())
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const programCards = await db
    .select({ id: cards.id })
    .from(cards)
    .where(eq(cards.programId, program.id))

  if (programCards.length === 0) {
    return {
      visitsToday: 0,
      visitsThisWeek: 0,
      visitsThisMonth: 0,
      totalCustomers: 0,
      rewardsRedeemedThisMonth: 0,
    }
  }

  const cardIds = programCards.map((c) => c.id)

  const cardIdArray = sql`ARRAY[${sql.join(cardIds.map((id) => sql`${id}`), sql`, `)}]::text[]`

  const [today, week, month, redeemed] = await Promise.all([
    db
      .select({ count: count() })
      .from(transactions)
      .where(
        and(
          sql`${transactions.cardId} = ANY(${cardIdArray})`,
          eq(transactions.type, 'earn'),
          gte(transactions.createdAt, startOfToday)
        )
      )
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(transactions)
      .where(
        and(
          sql`${transactions.cardId} = ANY(${cardIdArray})`,
          eq(transactions.type, 'earn'),
          gte(transactions.createdAt, startOfWeek)
        )
      )
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(transactions)
      .where(
        and(
          sql`${transactions.cardId} = ANY(${cardIdArray})`,
          eq(transactions.type, 'earn'),
          gte(transactions.createdAt, startOfMonth)
        )
      )
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(transactions)
      .where(
        and(
          sql`${transactions.cardId} = ANY(${cardIdArray})`,
          eq(transactions.type, 'redeem'),
          gte(transactions.createdAt, startOfMonth)
        )
      )
      .then((r) => r[0]?.count ?? 0),
  ])

  return {
    visitsToday: Number(today),
    visitsThisWeek: Number(week),
    visitsThisMonth: Number(month),
    totalCustomers: cardIds.length,
    rewardsRedeemedThisMonth: Number(redeemed),
  }
}
