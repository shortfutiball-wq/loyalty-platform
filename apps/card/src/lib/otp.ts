import { db, otpCodes } from '@loyalty/db'
import { eq, and, gt, isNull } from 'drizzle-orm'
import twilio from 'twilio'

function getClient() {
  return twilio(
    process.env.TWILIO_ACCOUNT_SID!,
    process.env.TWILIO_AUTH_TOKEN!
  )
}

function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function sendOtp(phoneHash: string, phoneE164: string): Promise<void> {
  const code = generateCode()
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

  await db.insert(otpCodes).values({ phoneHash, code, expiresAt })

  await getClient().messages.create({
    body: `Votre code de vérification : ${code}. Valable 10 minutes.`,
    from: process.env.TWILIO_PHONE_NUMBER!,
    to: phoneE164,
  })
}

export async function verifyOtp(phoneHash: string, code: string): Promise<boolean> {
  const now = new Date()

  const record = await db
    .select()
    .from(otpCodes)
    .where(
      and(
        eq(otpCodes.phoneHash, phoneHash),
        eq(otpCodes.code, code),
        gt(otpCodes.expiresAt, now),
        isNull(otpCodes.usedAt)
      )
    )
    .orderBy(otpCodes.createdAt)
    .limit(1)
    .then((rows) => rows[0])

  if (!record) return false

  await db
    .update(otpCodes)
    .set({ usedAt: now })
    .where(eq(otpCodes.id, record.id))

  return true
}
