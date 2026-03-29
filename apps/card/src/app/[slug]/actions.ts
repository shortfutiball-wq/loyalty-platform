'use server'

import { db, merchants, programs, customers, cards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { hashPhone } from '@/lib/hash'
import { sendOtp, verifyOtp } from '@/lib/otp'

export async function submitPhone(
  slug: string,
  _prev: unknown,
  formData: FormData
): Promise<{ error?: string }> {
  const phone = (formData.get('phone') as string)?.trim()
  if (!phone || phone.replace(/\D/g, '').length < 9) {
    return { error: 'Numéro de téléphone invalide.' }
  }

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.slug, slug))
    .then((r) => r[0])

  if (!merchant || merchant.status === 'suspended') {
    return { error: 'Programme indisponible.' }
  }

  const phoneHash = await hashPhone(phone)
  const phoneE164 = phone.startsWith('+') ? phone : `+33${phone.replace(/^0/, '')}`

  await sendOtp(phoneHash, phoneE164)

  const cookieStore = await cookies()
  cookieStore.set('otp_phone_hash', phoneHash, {
    httpOnly: true,
    maxAge: 600,
    path: '/',
  })

  redirect(`/${slug}/verify`)
}

export async function submitOtp(
  slug: string,
  _prev: unknown,
  formData: FormData
): Promise<{ error?: string }> {
  const code = (formData.get('code') as string)?.trim()
  const cookieStore = await cookies()
  const phoneHash = cookieStore.get('otp_phone_hash')?.value

  if (!phoneHash) return { error: 'Session expirée. Recommencez.' }

  const valid = await verifyOtp(phoneHash, code)
  if (!valid) return { error: 'Code invalide ou expiré.' }

  let customer = await db
    .select()
    .from(customers)
    .where(eq(customers.phoneHash, phoneHash))
    .then((r) => r[0])

  if (!customer) {
    const [created] = await db
      .insert(customers)
      .values({ phoneHash })
      .returning()
    customer = created
  }

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.slug, slug))
    .then((r) => r[0])

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchant.id))
    .then((r) => r[0])

  let card = await db
    .select()
    .from(cards)
    .where(eq(cards.customerId, customer.id))
    .then((rows) => rows.find((c) => c.programId === program.id))

  if (!card) {
    const expiresAt = program.expiryDays
      ? new Date(Date.now() + program.expiryDays * 24 * 60 * 60 * 1000)
      : undefined

    const [created] = await db
      .insert(cards)
      .values({
        customerId: customer.id,
        programId: program.id,
        ...(expiresAt ? { expiresAt } : {}),
      })
      .returning()
    card = created
  }

  cookieStore.set('card_id', card.id, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  })
  cookieStore.delete('otp_phone_hash')

  redirect(`/${slug}`)
}
