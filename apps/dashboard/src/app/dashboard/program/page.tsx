import { getAuthenticatedMerchant } from '@/lib/merchant'
import { db, programs, rewards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { ProgramForm } from './form'

export const dynamic = 'force-dynamic'

export default async function ProgramPage() {
  const merchant = await getAuthenticatedMerchant()

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchant.id))
    .then((r) => r[0] ?? null)

  const rewardsList = program
    ? await db.select().from(rewards).where(eq(rewards.programId, program.id))
    : []

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold">Programme de fidélité</h1>
      <ProgramForm program={program} rewards={rewardsList} />
    </div>
  )
}
