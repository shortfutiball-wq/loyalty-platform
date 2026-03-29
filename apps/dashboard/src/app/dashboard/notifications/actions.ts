'use server'

import { db, programs, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'
import { sendToAll, sendToInactive } from '@/lib/webpush'

export async function sendNotification(
  _prev: unknown,
  formData: FormData
): Promise<{ result?: string; error?: string }> {
  const { userId } = await auth()
  if (!userId) return { error: 'Non autorisé' }

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.clerkUserId, userId))
    .then((r) => r[0])

  if (!merchant) return { error: 'Marchand introuvable' }

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchant.id))
    .then((r) => r[0])

  if (!program) return { error: 'Programme non configuré.' }

  const title = formData.get('title') as string
  const body = formData.get('body') as string
  const segment = formData.get('segment') as string
  const inactiveDays = parseInt(formData.get('inactiveDays') as string) || 30

  let result: { sent: number; failed: number }

  if (segment === 'inactive') {
    result = await sendToInactive(program.id, inactiveDays, { title, body })
  } else {
    result = await sendToAll(program.id, { title, body })
  }

  return {
    result: `Envoyé à ${result.sent} client(s).${result.failed > 0 ? ` ${result.failed} échec(s).` : ''}`,
  }
}
