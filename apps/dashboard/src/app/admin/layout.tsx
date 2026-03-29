import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { sessionClaims } = await auth()

  if ((sessionClaims?.metadata as any)?.role !== 'admin') {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="border-b border-zinc-800 px-8 py-4">
        <div className="flex items-center gap-4">
          <span className="text-sm font-bold uppercase tracking-wider text-red-400">
            Admin
          </span>
          <span className="text-zinc-600">|</span>
          <a href="/admin/merchants" className="text-sm text-zinc-400 hover:text-white">
            Marchands
          </a>
        </div>
      </div>
      <div className="p-8">{children}</div>
    </div>
  )
}
