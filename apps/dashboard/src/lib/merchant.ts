import { auth } from '@clerk/nextjs/server'
import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import type { Merchant } from '@loyalty/db'

export async function getAuthenticatedMerchant(): Promise<Merchant> {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.clerkUserId, userId))
    .then((r) => r[0])

  if (!merchant) redirect('/onboarding')
  if (merchant.status === 'suspended') redirect('/suspended')

  return merchant
}
