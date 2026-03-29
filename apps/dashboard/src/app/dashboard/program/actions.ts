'use server'

import { db, programs, rewards, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'

async function getMerchantId(): Promise<string> {
  const { userId } = await auth()
  if (!userId) throw new Error('Non autorisé')
  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.clerkUserId, userId))
    .then((r) => r[0])
  if (!merchant) throw new Error('Marchand introuvable')
  return merchant.id
}

export async function upsertProgram(
  _prev: unknown,
  formData: FormData
): Promise<{ error?: string }> {
  const merchantId = await getMerchantId()

  const type = formData.get('type') as string
  const pointsPerVisit = parseInt(formData.get('pointsPerVisit') as string) || 10
  const pointsPerEuro = parseInt(formData.get('pointsPerEuro') as string) || 1
  const stampsRequired = parseInt(formData.get('stampsRequired') as string) || 10
  const expiryDays = parseInt(formData.get('expiryDays') as string) || 180
  const welcomeMessage = formData.get('welcomeMessage') as string

  const existing = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchantId))
    .then((r) => r[0])

  if (existing) {
    await db
      .update(programs)
      .set({ type: type as any, pointsPerVisit, pointsPerEuro, stampsRequired, expiryDays, welcomeMessage })
      .where(eq(programs.id, existing.id))
  } else {
    await db.insert(programs).values({
      merchantId,
      type: type as any,
      pointsPerVisit,
      pointsPerEuro,
      stampsRequired,
      expiryDays,
      welcomeMessage,
    })
  }

  revalidatePath('/dashboard/program')
  return {}
}

export async function addReward(
  _prev: unknown,
  formData: FormData
): Promise<{ error?: string }> {
  const merchantId = await getMerchantId()

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchantId))
    .then((r) => r[0])

  if (!program) return { error: "Configurez d'abord le type de programme." }

  await db.insert(rewards).values({
    programId: program.id,
    name: formData.get('name') as string,
    description: (formData.get('description') as string) || undefined,
    pointsRequired: parseInt(formData.get('pointsRequired') as string),
  })

  revalidatePath('/dashboard/program')
  return {}
}

export async function deleteReward(rewardId: string): Promise<void> {
  await getMerchantId()
  await db.delete(rewards).where(eq(rewards.id, rewardId))
  revalidatePath('/dashboard/program')
}
