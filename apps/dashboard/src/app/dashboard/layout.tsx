import { DashboardNav } from '@/components/dashboard-nav'
import { UserButton } from '@clerk/nextjs'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex h-screen bg-zinc-950 text-white">
      {/* Sidebar */}
      <aside className="flex w-56 flex-col border-r border-zinc-800">
        <div className="flex items-center gap-2 border-b border-zinc-800 p-4">
          <span className="text-sm font-bold">Fidélité Pro</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          <DashboardNav />
        </div>
        <div className="border-t border-zinc-800 p-4">
          <UserButton afterSignOutUrl="/sign-in" />
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  )
}
