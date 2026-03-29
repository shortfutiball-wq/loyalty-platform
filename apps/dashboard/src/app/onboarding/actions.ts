'use server'

import { auth } from '@clerk/nextjs/server'
import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'

export async function createMerchant(
  _prev: unknown,
  formData: FormData
): Promise<{ error?: string }> {
  const { userId } = await auth()
  if (!userId) return { error: 'Non autorisé' }

  const name = (formData.get('name') as string)?.trim()
  const slug = (formData.get('slug') as string)?.trim().toLowerCase()

  if (!name || !slug) return { error: 'Nom et slug requis.' }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return { error: 'Slug invalide (lettres minuscules, chiffres, tirets uniquement).' }
  }

  const existing = await db
    .select()
    .from(merchants)
    .where(eq(merchants.slug, slug))
    .then((r) => r[0])

  if (existing) return { error: 'Ce slug est déjà utilisé.' }

  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)

  await db.insert(merchants).values({
    name,
    slug,
    clerkUserId: userId,
    trialEndsAt,
  })

  redirect('/dashboard')
}
