'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Settings,
  Palette,
  Users,
  Bell,
  ScanLine,
  Gift,
} from 'lucide-react'

const items = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Accueil' },
  { href: '/dashboard/program', icon: Gift, label: 'Programme' },
  { href: '/dashboard/appearance', icon: Palette, label: 'Apparence' },
  { href: '/dashboard/customers', icon: Users, label: 'Clients' },
  { href: '/dashboard/notifications', icon: Bell, label: 'Notifications' },
  { href: '/dashboard/scanner', icon: ScanLine, label: 'Scanner' },
]

export function DashboardNav() {
  const pathname = usePathname()

  return (
    <nav className="flex h-full flex-col gap-1 p-4">
      {items.map((item) => {
        const active = pathname === item.href
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
              active
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
