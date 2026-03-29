'use server'

import { db, cashiers, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'

async function getMerchantId(): Promise<string> {
  const { userId } = await auth()
  if (!userId) throw new Error('Non autorisé')
  const m = await db
    .select()
    .from(merchants)
    .where(eq(merchants.clerkUserId, userId))
    .then((r) => r[0])
  if (!m) throw new Error('Introuvable')
  return m.id
}

export async function createCashier(formData: FormData): Promise<void> {
  const merchantId = await getMerchantId()
  await db.insert(cashiers).values({
    merchantId,
    name: formData.get('name') as string,
  })
  revalidatePath('/dashboard/scanner')
}

export async function deleteCashier(cashierId: string): Promise<void> {
  await getMerchantId()
  await db.delete(cashiers).where(eq(cashiers.id, cashierId))
  revalidatePath('/dashboard/scanner')
}
