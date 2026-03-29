'use server'

import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { put } from '@vercel/blob'
import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'

async function getMerchant() {
  const { userId } = await auth()
  if (!userId) throw new Error('Non autorisé')
  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.clerkUserId, userId))
    .then((r) => r[0])
  if (!merchant) throw new Error('Introuvable')
  return merchant
}

export async function updateAppearance(
  _prev: unknown,
  formData: FormData
): Promise<{ error?: string }> {
  const merchant = await getMerchant()

  const primaryColor = formData.get('primaryColor') as string
  const secondaryColor = formData.get('secondaryColor') as string
  const logoFile = formData.get('logo') as File | null

  let logoUrl = merchant.logoUrl

  if (logoFile && logoFile.size > 0) {
    if (logoFile.size > 2 * 1024 * 1024) {
      return { error: 'Logo trop lourd (max 2 Mo).' }
    }

    const blob = await put(`logos/${merchant.id}/${logoFile.name}`, logoFile, {
      access: 'public',
      addRandomSuffix: true,
    })
    logoUrl = blob.url
  }

  await db
    .update(merchants)
    .set({ primaryColor, secondaryColor, logoUrl })
    .where(eq(merchants.id, merchant.id))

  revalidatePath('/dashboard/appearance')
  return {}
}
