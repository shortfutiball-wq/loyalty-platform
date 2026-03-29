'use server'

import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

export async function suspendMerchant(
  merchantId: string,
  formData: FormData
): Promise<void> {
  const reason = formData.get('reason') as string
  await db
    .update(merchants)
    .set({
      status: 'suspended',
      suspendedAt: new Date(),
      suspensionReason: reason || 'Non-paiement',
    })
    .where(eq(merchants.id, merchantId))
  revalidatePath(`/admin/merchants/${merchantId}`)
}

export async function reactivateMerchant(merchantId: string): Promise<void> {
  await db
    .update(merchants)
    .set({
      status: 'active',
      suspendedAt: null,
      suspensionReason: null,
    })
    .where(eq(merchants.id, merchantId))
  revalidatePath(`/admin/merchants/${merchantId}`)
}
