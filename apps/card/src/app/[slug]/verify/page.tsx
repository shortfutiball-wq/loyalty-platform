import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { OtpForm } from '@/components/otp-form'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function VerifyPage({ params }: Props) {
  const { slug } = await params

  const cookieStore = await cookies()
  const phoneHash = cookieStore.get('otp_phone_hash')?.value
  if (!phoneHash) redirect(`/${slug}`)

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.slug, slug))
    .then((r) => r[0])

  if (!merchant) notFound()

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: merchant.primaryColor + '22' }}
    >
      <OtpForm slug={slug} primaryColor={merchant.primaryColor} />
    </div>
  )
}
