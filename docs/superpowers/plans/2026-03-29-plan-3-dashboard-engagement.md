# Plan 3 — Dashboard Marchand + Engagement + Admin Hugo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implémenter le dashboard marchand complet (stats, programme, apparence, clients, notifications, scanner link), les notifications Web Push avec segmentation, les crons automatiques, et le panneau admin Hugo (gestion marchands + suspension).

**Architecture:** Toutes les mutations via Server Actions. Les stats sont calculées à la volée depuis `transactions` (pas de table agrégée — suffisant pour le volume initial). Web Push via la librairie `web-push` côté serveur. Cron Jobs Vercel configurés dans `vercel.json` de `apps/dashboard`. Admin Hugo identifié par `sessionClaims.metadata.role === 'admin'` (Clerk).

**Tech Stack:** Next.js 16 Server Actions, Clerk, Drizzle, web-push, Vercel Cron Jobs, Vercel Blob (upload logo), recharts (graphiques).

**Prérequis :** Plans 1 et 2 complétés.

---

## Task 1 : Layout dashboard marchand

**Files:**
- Create: `apps/dashboard/src/app/dashboard/layout.tsx`
- Create: `apps/dashboard/src/components/dashboard-nav.tsx`
- Create: `apps/dashboard/src/lib/merchant.ts`

- [ ] **Step 1 : Créer `apps/dashboard/src/lib/merchant.ts`**

Helper réutilisé partout pour récupérer le marchand connecté.

```typescript
import { auth } from '@clerk/nextjs/server'
import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import type { Merchant } from '@loyalty/db'

export async function getAuthenticatedMerchant(): Promise<Merchant> {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.clerkUserId, userId))
    .then((r) => r[0])

  if (!merchant) redirect('/onboarding')
  if (merchant.status === 'suspended') redirect('/suspended')

  return merchant
}
```

- [ ] **Step 2 : Créer `apps/dashboard/src/components/dashboard-nav.tsx`**

```typescript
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
  { href: '/dashboard/settings', icon: Settings, label: 'Paramètres' },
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
```

- [ ] **Step 3 : Créer `apps/dashboard/src/app/dashboard/layout.tsx`**

```typescript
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
      <aside className="w-56 border-r border-zinc-800 flex flex-col">
        <div className="flex items-center gap-2 p-4 border-b border-zinc-800">
          <span className="font-bold text-sm">Fidélité Pro</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          <DashboardNav />
        </div>
        <div className="p-4 border-t border-zinc-800">
          <UserButton afterSignOutUrl="/sign-in" />
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  )
}
```

- [ ] **Step 4 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/dashboard/layout.tsx \
        apps/dashboard/src/components/dashboard-nav.tsx \
        apps/dashboard/src/lib/merchant.ts
git commit -m "feat(dashboard): add layout with sidebar navigation"
```

---

## Task 2 : Page d'accueil dashboard (stats)

**Files:**
- Modify: `apps/dashboard/src/app/dashboard/page.tsx`
- Create: `apps/dashboard/src/lib/stats.ts`

- [ ] **Step 1 : Créer `apps/dashboard/src/lib/stats.ts`**

```typescript
import { db, transactions, cards, programs } from '@loyalty/db'
import { eq, and, gte, count, sql } from 'drizzle-orm'

export interface DashboardStats {
  visitsToday: number
  visitsThisWeek: number
  visitsThisMonth: number
  totalCustomers: number
  rewardsRedeemedThisMonth: number
}

export async function getDashboardStats(merchantId: string): Promise<DashboardStats> {
  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchantId))
    .then((r) => r[0])

  if (!program) {
    return {
      visitsToday: 0,
      visitsThisWeek: 0,
      visitsThisMonth: 0,
      totalCustomers: 0,
      rewardsRedeemedThisMonth: 0,
    }
  }

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfWeek = new Date(startOfToday)
  startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay())
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  // Sous-requête : card_ids du programme
  const programCards = await db
    .select({ id: cards.id })
    .from(cards)
    .where(eq(cards.programId, program.id))

  if (programCards.length === 0) {
    return {
      visitsToday: 0,
      visitsThisWeek: 0,
      visitsThisMonth: 0,
      totalCustomers: 0,
      rewardsRedeemedThisMonth: 0,
    }
  }

  const cardIds = programCards.map((c) => c.id)

  const [today, week, month, totalCustomers, redeemed] = await Promise.all([
    db
      .select({ count: count() })
      .from(transactions)
      .where(
        and(
          sql`${transactions.cardId} = ANY(ARRAY[${sql.join(cardIds.map(id => sql`${id}`), sql`, `)}]::text[])`,
          eq(transactions.type, 'earn'),
          gte(transactions.createdAt, startOfToday)
        )
      )
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(transactions)
      .where(
        and(
          sql`${transactions.cardId} = ANY(ARRAY[${sql.join(cardIds.map(id => sql`${id}`), sql`, `)}]::text[])`,
          eq(transactions.type, 'earn'),
          gte(transactions.createdAt, startOfWeek)
        )
      )
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(transactions)
      .where(
        and(
          sql`${transactions.cardId} = ANY(ARRAY[${sql.join(cardIds.map(id => sql`${id}`), sql`, `)}]::text[])`,
          eq(transactions.type, 'earn'),
          gte(transactions.createdAt, startOfMonth)
        )
      )
      .then((r) => r[0]?.count ?? 0),

    Promise.resolve(cardIds.length),

    db
      .select({ count: count() })
      .from(transactions)
      .where(
        and(
          sql`${transactions.cardId} = ANY(ARRAY[${sql.join(cardIds.map(id => sql`${id}`), sql`, `)}]::text[])`,
          eq(transactions.type, 'redeem'),
          gte(transactions.createdAt, startOfMonth)
        )
      )
      .then((r) => r[0]?.count ?? 0),
  ])

  return {
    visitsToday: Number(today),
    visitsThisWeek: Number(week),
    visitsThisMonth: Number(month),
    totalCustomers: Number(totalCustomers),
    rewardsRedeemedThisMonth: Number(redeemed),
  }
}
```

- [ ] **Step 2 : Remplacer `apps/dashboard/src/app/dashboard/page.tsx`**

```typescript
import { getAuthenticatedMerchant } from '@/lib/merchant'
import { getDashboardStats } from '@/lib/stats'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, TrendingUp, Gift, Calendar } from 'lucide-react'

export default async function DashboardPage() {
  const merchant = await getAuthenticatedMerchant()
  const stats = await getDashboardStats(merchant.id)

  const statCards = [
    {
      title: "Visites aujourd'hui",
      value: stats.visitsToday,
      icon: Calendar,
    },
    {
      title: 'Visites ce mois',
      value: stats.visitsThisMonth,
      icon: TrendingUp,
    },
    {
      title: 'Clients inscrits',
      value: stats.totalCustomers,
      icon: Users,
    },
    {
      title: 'Récompenses ce mois',
      value: stats.rewardsRedeemedThisMonth,
      icon: Gift,
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{merchant.name}</h1>
        <p className="text-zinc-400 mt-1">Vue d&apos;ensemble de votre programme</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className="bg-zinc-900 border-zinc-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-zinc-400">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-zinc-500" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/dashboard/page.tsx apps/dashboard/src/lib/stats.ts
git commit -m "feat(dashboard): add stats overview page"
```

---

## Task 3 : Page configuration du programme fidélité

**Files:**
- Create: `apps/dashboard/src/app/dashboard/program/page.tsx`
- Create: `apps/dashboard/src/app/dashboard/program/actions.ts`

- [ ] **Step 1 : Créer `apps/dashboard/src/app/dashboard/program/actions.ts`**

```typescript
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
  formData: FormData
): Promise<{ error?: string }> {
  const merchantId = await getMerchantId()

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchantId))
    .then((r) => r[0])

  if (!program) return { error: 'Configurez d\'abord le type de programme.' }

  await db.insert(rewards).values({
    programId: program.id,
    name: formData.get('name') as string,
    description: formData.get('description') as string | undefined,
    pointsRequired: parseInt(formData.get('pointsRequired') as string),
  })

  revalidatePath('/dashboard/program')
  return {}
}

export async function deleteReward(rewardId: string): Promise<void> {
  await getMerchantId() // vérification auth
  await db.delete(rewards).where(eq(rewards.id, rewardId))
  revalidatePath('/dashboard/program')
}
```

- [ ] **Step 2 : Créer `apps/dashboard/src/app/dashboard/program/page.tsx`**

```typescript
import { getAuthenticatedMerchant } from '@/lib/merchant'
import { db, programs, rewards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { upsertProgram, addReward, deleteReward } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Trash2, Plus } from 'lucide-react'

export default async function ProgramPage() {
  const merchant = await getAuthenticatedMerchant()

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchant.id))
    .then((r) => r[0])

  const rewardsList = program
    ? await db.select().from(rewards).where(eq(rewards.programId, program.id))
    : []

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="text-2xl font-bold">Programme de fidélité</h1>

      {/* Configuration du programme */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white">Règles de points</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={upsertProgram} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-zinc-400">Type de programme</Label>
              <select
                name="type"
                defaultValue={program?.type ?? 'stamps'}
                className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-white"
              >
                <option value="stamps">Tampons (ex: 10 cafés = 1 offert)</option>
                <option value="points_visit">Points par visite</option>
                <option value="points_amount">Points par montant dépensé</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-zinc-400">Tampons requis</Label>
                <Input
                  name="stampsRequired"
                  type="number"
                  defaultValue={program?.stampsRequired ?? 10}
                  className="bg-zinc-800 border-zinc-700 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Points par visite</Label>
                <Input
                  name="pointsPerVisit"
                  type="number"
                  defaultValue={program?.pointsPerVisit ?? 10}
                  className="bg-zinc-800 border-zinc-700 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Points par euro</Label>
                <Input
                  name="pointsPerEuro"
                  type="number"
                  defaultValue={program?.pointsPerEuro ?? 1}
                  className="bg-zinc-800 border-zinc-700 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Expiration (jours)</Label>
                <Input
                  name="expiryDays"
                  type="number"
                  defaultValue={program?.expiryDays ?? 180}
                  className="bg-zinc-800 border-zinc-700 text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Message de bienvenue</Label>
              <Input
                name="welcomeMessage"
                defaultValue={program?.welcomeMessage ?? ''}
                placeholder="Bienvenue dans notre programme !"
                className="bg-zinc-800 border-zinc-700 text-white"
              />
            </div>

            <Button type="submit" className="w-full">
              Enregistrer
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Récompenses */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white">Récompenses</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {rewardsList.map((reward) => (
            <div
              key={reward.id}
              className="flex items-center justify-between rounded-lg bg-zinc-800 px-4 py-3"
            >
              <div>
                <p className="font-medium text-white">{reward.name}</p>
                {reward.description && (
                  <p className="text-sm text-zinc-400">{reward.description}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="secondary">{reward.pointsRequired} pts</Badge>
                <form action={deleteReward.bind(null, reward.id)}>
                  <button type="submit" className="text-zinc-500 hover:text-red-400">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          ))}

          {/* Ajouter une récompense */}
          <form action={addReward} className="space-y-3 pt-4 border-t border-zinc-800">
            <p className="text-sm font-medium text-zinc-400">Ajouter une récompense</p>
            <div className="grid grid-cols-2 gap-3">
              <Input
                name="name"
                placeholder="Ex: Café offert"
                className="bg-zinc-800 border-zinc-700 text-white"
                required
              />
              <Input
                name="pointsRequired"
                type="number"
                placeholder="Points requis"
                className="bg-zinc-800 border-zinc-700 text-white"
                required
              />
            </div>
            <Input
              name="description"
              placeholder="Description (optionnel)"
              className="bg-zinc-800 border-zinc-700 text-white"
            />
            <Button type="submit" variant="outline" className="border-zinc-700 text-white">
              <Plus className="mr-2 h-4 w-4" />
              Ajouter
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 3 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/dashboard/program/
git commit -m "feat(dashboard): add program configuration page"
```

---

## Task 4 : Page apparence (logo + couleurs)

**Files:**
- Create: `apps/dashboard/src/app/dashboard/appearance/page.tsx`
- Create: `apps/dashboard/src/app/dashboard/appearance/actions.ts`

- [ ] **Step 1 : Ajouter `@vercel/blob` dans `apps/dashboard/package.json`**

Dans `"dependencies"`, ajouter :
```json
"@vercel/blob": "^0.27.0"
```

Puis :
```bash
cd C:/Users/hugod/loyalty-platform
npm install
```

Ajouter dans `apps/dashboard/.env.example` :
```
# Vercel Blob (upload logos)
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxxxxxxxxx
```

- [ ] **Step 2 : Créer `apps/dashboard/src/app/dashboard/appearance/actions.ts`**

```typescript
'use server'

import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { put } from '@vercel/blob'
import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'

async function getMerchant() {
  const { userId } = await auth()
  if (!userId) throw new Error('Non autorisé')
  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.clerkUserId, userId))
    .then((r) => r[0])
  if (!merchant) throw new Error('Introuvable')
  return merchant
}

export async function updateAppearance(
  formData: FormData
): Promise<{ error?: string }> {
  const merchant = await getMerchant()

  const primaryColor = formData.get('primaryColor') as string
  const secondaryColor = formData.get('secondaryColor') as string
  const logoFile = formData.get('logo') as File | null

  let logoUrl = merchant.logoUrl

  if (logoFile && logoFile.size > 0) {
    if (logoFile.size > 2 * 1024 * 1024) {
      return { error: 'Logo trop lourd (max 2 Mo).' }
    }

    const blob = await put(`logos/${merchant.id}/${logoFile.name}`, logoFile, {
      access: 'public',
      addRandomSuffix: true,
    })
    logoUrl = blob.url
  }

  await db
    .update(merchants)
    .set({ primaryColor, secondaryColor, logoUrl })
    .where(eq(merchants.id, merchant.id))

  revalidatePath('/dashboard/appearance')
  return {}
}
```

- [ ] **Step 3 : Créer `apps/dashboard/src/app/dashboard/appearance/page.tsx`**

```typescript
import { getAuthenticatedMerchant } from '@/lib/merchant'
import { updateAppearance } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default async function AppearancePage() {
  const merchant = await getAuthenticatedMerchant()

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="text-2xl font-bold">Apparence de la carte</h1>

      <div className="grid grid-cols-2 gap-8">
        {/* Formulaire */}
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-white">Personnalisation</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={updateAppearance} className="space-y-4">
              <div className="space-y-2">
                <Label className="text-zinc-400">Logo (PNG/JPG, max 2 Mo)</Label>
                <Input
                  name="logo"
                  type="file"
                  accept="image/*"
                  className="bg-zinc-800 border-zinc-700 text-white file:text-white file:bg-zinc-700 file:border-0 file:rounded file:px-3 file:py-1 file:mr-3"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-400">Couleur principale</Label>
                <div className="flex gap-3 items-center">
                  <input
                    name="primaryColor"
                    type="color"
                    defaultValue={merchant.primaryColor}
                    className="h-10 w-16 cursor-pointer rounded border border-zinc-700 bg-transparent"
                  />
                  <span className="text-sm text-zinc-400">{merchant.primaryColor}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-400">Couleur secondaire</Label>
                <div className="flex gap-3 items-center">
                  <input
                    name="secondaryColor"
                    type="color"
                    defaultValue={merchant.secondaryColor}
                    className="h-10 w-16 cursor-pointer rounded border border-zinc-700 bg-transparent"
                  />
                  <span className="text-sm text-zinc-400">{merchant.secondaryColor}</span>
                </div>
              </div>

              <Button type="submit" className="w-full">
                Enregistrer
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Aperçu */}
        <div className="space-y-2">
          <p className="text-sm text-zinc-400">Aperçu de la carte</p>
          <div
            className="rounded-2xl p-6 min-h-64 flex flex-col justify-between"
            style={{ backgroundColor: merchant.primaryColor }}
          >
            {merchant.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={merchant.logoUrl}
                alt="Logo"
                className="h-12 w-12 rounded-full object-cover"
              />
            )}
            <div>
              <p className="text-2xl font-bold" style={{ color: merchant.secondaryColor }}>
                {merchant.name}
              </p>
              <p className="text-sm mt-1" style={{ color: merchant.secondaryColor + 'aa' }}>
                Carte de fidélité
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/dashboard/appearance/
git commit -m "feat(dashboard): add appearance customization with Vercel Blob logo upload"
```

---

## Task 5 : Page clients

**Files:**
- Create: `apps/dashboard/src/app/dashboard/customers/page.tsx`

- [ ] **Step 1 : Créer `apps/dashboard/src/app/dashboard/customers/page.tsx`**

```typescript
import { getAuthenticatedMerchant } from '@/lib/merchant'
import { db, cards, programs, transactions } from '@loyalty/db'
import { eq, desc, count } from 'drizzle-orm'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default async function CustomersPage() {
  const merchant = await getAuthenticatedMerchant()

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, merchant.id))
    .then((r) => r[0])

  if (!program) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Clients</h1>
        <p className="text-zinc-400">
          Configurez d&apos;abord votre programme de fidélité.
        </p>
      </div>
    )
  }

  const customerCards = await db
    .select()
    .from(cards)
    .where(eq(cards.programId, program.id))
    .orderBy(desc(cards.lastVisitAt))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clients</h1>
        <Badge variant="secondary">{customerCards.length} inscrits</Badge>
      </div>

      <div className="rounded-xl border border-zinc-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-zinc-900 border-b border-zinc-800">
            <tr>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium">Client</th>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium">Solde</th>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium">Dernière visite</th>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium">Inscription</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {customerCards.map((card, i) => (
              <tr key={card.id} className="bg-zinc-950 hover:bg-zinc-900/50">
                <td className="px-4 py-3 text-white">Client #{i + 1}</td>
                <td className="px-4 py-3">
                  {program.type === 'stamps' ? (
                    <span className="text-white">{card.stampsCount} tampons</span>
                  ) : (
                    <span className="text-white">{card.pointsBalance} pts</span>
                  )}
                </td>
                <td className="px-4 py-3 text-zinc-400">
                  {card.lastVisitAt
                    ? new Date(card.lastVisitAt).toLocaleDateString('fr-FR')
                    : '—'}
                </td>
                <td className="px-4 py-3 text-zinc-400">
                  {new Date(card.createdAt).toLocaleDateString('fr-FR')}
                </td>
              </tr>
            ))}
            {customerCards.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                  Aucun client inscrit pour l&apos;instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 2 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/dashboard/customers/
git commit -m "feat(dashboard): add customers list page"
```

---

## Task 6 : Page scanner (lien pour le caissier)

**Files:**
- Create: `apps/dashboard/src/app/dashboard/scanner/page.tsx`
- Create: `apps/dashboard/src/app/dashboard/scanner/actions.ts`

- [ ] **Step 1 : Créer `apps/dashboard/src/app/dashboard/scanner/actions.ts`**

```typescript
'use server'

import { db, cashiers, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'

async function getMerchantId(): Promise<string> {
  const { userId } = await auth()
  if (!userId) throw new Error('Non autorisé')
  const m = await db
    .select()
    .from(merchants)
    .where(eq(merchants.clerkUserId, userId))
    .then((r) => r[0])
  if (!m) throw new Error('Introuvable')
  return m.id
}

export async function createCashier(formData: FormData): Promise<void> {
  const merchantId = await getMerchantId()
  await db.insert(cashiers).values({
    merchantId,
    name: formData.get('name') as string,
  })
  revalidatePath('/dashboard/scanner')
}

export async function deleteCashier(cashierId: string): Promise<void> {
  await getMerchantId()
  await db.delete(cashiers).where(eq(cashiers.id, cashierId))
  revalidatePath('/dashboard/scanner')
}
```

- [ ] **Step 2 : Créer `apps/dashboard/src/app/dashboard/scanner/page.tsx`**

```typescript
import { getAuthenticatedMerchant } from '@/lib/merchant'
import { db, cashiers } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { createCashier, deleteCashier } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Trash2, Copy, ScanLine } from 'lucide-react'

export default async function ScannerPage() {
  const merchant = await getAuthenticatedMerchant()

  const cashiersList = await db
    .select()
    .from(cashiers)
    .where(eq(cashiers.merchantId, merchant.id))

  const baseUrl = process.env.NEXT_PUBLIC_DASHBOARD_URL ?? 'http://localhost:3000'

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="text-2xl font-bold">Scanner caissier</h1>
      <p className="text-zinc-400 -mt-4 text-sm">
        Partagez ce lien avec vos caissiers. Ils n&apos;ont pas besoin de compte.
      </p>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white">Vos caissiers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {cashiersList.map((cashier) => {
            const scanUrl = `${baseUrl}/scan/${cashier.scannerToken}`
            return (
              <div
                key={cashier.id}
                className="flex items-center justify-between rounded-lg bg-zinc-800 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-white">{cashier.name}</p>
                  <p className="text-xs text-zinc-500 mt-1 font-mono truncate max-w-xs">
                    {scanUrl}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={scanUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-400 hover:text-white"
                  >
                    <ScanLine className="h-4 w-4" />
                  </a>
                  <form action={deleteCashier.bind(null, cashier.id)}>
                    <button type="submit" className="text-zinc-500 hover:text-red-400">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </div>
            )
          })}

          <form action={createCashier} className="flex gap-3 pt-4 border-t border-zinc-800">
            <Input
              name="name"
              placeholder="Nom du caissier (ex: Marie)"
              className="bg-zinc-800 border-zinc-700 text-white flex-1"
              required
            />
            <Button type="submit" variant="outline" className="border-zinc-700 text-white">
              Ajouter
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

Ajouter dans `apps/dashboard/.env.example` :
```
NEXT_PUBLIC_DASHBOARD_URL=https://app.fidelitepro.com
```

- [ ] **Step 3 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/dashboard/scanner/
git commit -m "feat(dashboard): add scanner link management page"
```

---

## Task 7 : Notifications Web Push — setup VAPID + abonnement

**Files:**
- Create: `apps/card/src/lib/push.ts`
- Create: `apps/card/src/app/api/push/subscribe/route.ts`
- Create: `apps/card/public/sw.js`

- [ ] **Step 1 : Générer les clés VAPID (une seule fois)**

```bash
npx web-push generate-vapid-keys
```

Copier les deux clés générées dans `apps/card/.env.local` :
```
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<clé publique>
VAPID_PRIVATE_KEY=<clé privée>
VAPID_MAILTO=mailto:contact@fidelitepro.com
```

Et dans `apps/dashboard/.env.local` (mêmes clés — partagées) :
```
VAPID_PRIVATE_KEY=<clé privée>
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<clé publique>
VAPID_MAILTO=mailto:contact@fidelitepro.com
```

- [ ] **Step 2 : Créer `apps/card/public/sw.js`** — Service Worker

```javascript
// Service Worker minimal pour Web Push
self.addEventListener('push', function (event) {
  const data = event.data ? event.data.json() : {}
  const title = data.title || 'Fidélité Pro'
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', function (event) {
  event.notification.close()
  event.waitUntil(clients.openWindow('/'))
})
```

- [ ] **Step 3 : Créer `apps/card/src/lib/push.ts`**

```typescript
/**
 * Enregistre le service worker et demande l'autorisation de notification.
 * Retourne la PushSubscription sérialisée en JSON, ou null si refusé.
 */
export async function subscribeToPush(): Promise<string | null> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return null

  const registration = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
  const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey)

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  })

  return JSON.stringify(subscription)
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)))
}
```

- [ ] **Step 4 : Créer `apps/card/src/app/api/push/subscribe/route.ts`**

```typescript
import { db, cards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const cookieStore = await cookies()
  const cardId = cookieStore.get('card_id')?.value
  if (!cardId) return NextResponse.json({ error: 'Non identifié' }, { status: 401 })

  const { subscription } = await req.json()
  if (!subscription) return NextResponse.json({ error: 'Subscription manquante' }, { status: 400 })

  await db
    .update(cards)
    .set({ pushSubscription: JSON.stringify(subscription) })
    .where(eq(cards.id, cardId))

  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 5 : Déclencher l'abonnement depuis la `CardView`**

Dans `apps/card/src/components/card-view.tsx`, ajouter dans le `useEffect` existant (après le polling) :

```typescript
// Demander l'abonnement push (une seule fois)
useEffect(() => {
  async function askPush() {
    if ('serviceWorker' in navigator && 'Notification' in window) {
      const { subscribeToPush } = await import('@/lib/push')
      const sub = await subscribeToPush()
      if (sub) {
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: JSON.parse(sub) }),
        })
      }
    }
  }
  // Délai de 3s pour ne pas bloquer l'affichage
  const timer = setTimeout(askPush, 3000)
  return () => clearTimeout(timer)
}, []) // une seule fois au montage
```

- [ ] **Step 6 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/card/src/lib/push.ts \
        apps/card/src/app/api/push/ \
        apps/card/public/sw.js \
        apps/card/src/components/card-view.tsx
git commit -m "feat(card): add Web Push subscription (VAPID)"
```

---

## Task 8 : Envoi de notifications depuis le dashboard

**Files:**
- Create: `apps/dashboard/src/lib/webpush.ts`
- Create: `apps/dashboard/src/app/dashboard/notifications/page.tsx`
- Create: `apps/dashboard/src/app/dashboard/notifications/actions.ts`

- [ ] **Step 1 : Créer `apps/dashboard/src/lib/webpush.ts`**

```typescript
import webpush from 'web-push'
import { db, cards, programs } from '@loyalty/db'
import { eq, lt, isNotNull } from 'drizzle-orm'

webpush.setVapidDetails(
  process.env.VAPID_MAILTO!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export interface PushPayload {
  title: string
  body: string
}

/** Envoie une notification à toutes les cartes avec une push subscription */
export async function sendToAll(
  programId: string,
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  const programCards = await db
    .select()
    .from(cards)
    .where(eq(cards.programId, programId))

  return sendToCards(programCards, payload)
}

/** Envoie aux clients inactifs depuis X jours */
export async function sendToInactive(
  programId: string,
  days: number,
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

  const programCards = await db
    .select()
    .from(cards)
    .where(eq(cards.programId, programId))

  const inactive = programCards.filter(
    (c) => !c.lastVisitAt || c.lastVisitAt < cutoff
  )

  return sendToCards(inactive, payload)
}

type CardRow = { pushSubscription: string | null }

async function sendToCards(
  cards: CardRow[],
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  let sent = 0
  let failed = 0

  for (const card of cards) {
    if (!card.pushSubscription) continue
    try {
      await webpush.sendNotification(
        JSON.parse(card.pushSubscription),
        JSON.stringify(payload)
      )
      sent++
    } catch {
      failed++
    }
  }

  return { sent, failed }
}
```

- [ ] **Step 2 : Créer `apps/dashboard/src/app/dashboard/notifications/actions.ts`**

```typescript
'use server'

import { db, programs, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'
import { sendToAll, sendToInactive } from '@/lib/webpush'

export async function sendNotification(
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
    result: `Envoyé à ${result.sent} client(s). ${result.failed > 0 ? `${result.failed} échec(s).` : ''}`,
  }
}
```

- [ ] **Step 3 : Créer `apps/dashboard/src/app/dashboard/notifications/page.tsx`**

```typescript
'use client'

import { useActionState } from 'react'
import { sendNotification } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export default function NotificationsPage() {
  const [state, action, pending] = useActionState(sendNotification, undefined)

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="text-2xl font-bold">Notifications</h1>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white">Envoyer une notification push</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={action} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-zinc-400">Titre</Label>
              <Input
                name="title"
                placeholder="Ex: Offre spéciale ce week-end !"
                className="bg-zinc-800 border-zinc-700 text-white"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Message</Label>
              <Textarea
                name="body"
                placeholder="Ex: -20% sur tous les menus samedi."
                className="bg-zinc-800 border-zinc-700 text-white resize-none"
                rows={3}
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Segmentation</Label>
              <select
                name="segment"
                className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-white"
              >
                <option value="all">Tous les clients</option>
                <option value="inactive">Clients inactifs</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Inactifs depuis (jours)</Label>
              <Input
                name="inactiveDays"
                type="number"
                defaultValue={30}
                className="bg-zinc-800 border-zinc-700 text-white"
              />
            </div>

            {state?.result && (
              <p className="text-sm text-green-400">{state.result}</p>
            )}
            {state?.error && (
              <p className="text-sm text-red-400">{state.error}</p>
            )}

            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Envoi…' : 'Envoyer maintenant'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 4 : Ajouter `textarea` shadcn**

```bash
cd apps/dashboard
npx shadcn@latest add textarea
```

- [ ] **Step 5 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/lib/webpush.ts \
        apps/dashboard/src/app/dashboard/notifications/
git commit -m "feat(dashboard): add Web Push notification sending with segmentation"
```

---

## Task 9 : Cron jobs automatiques

**Files:**
- Create: `apps/dashboard/src/app/api/cron/inactive/route.ts`
- Create: `apps/dashboard/vercel.json`

- [ ] **Step 1 : Créer `apps/dashboard/src/app/api/cron/inactive/route.ts`**

```typescript
import { db, cards, programs, merchants } from '@loyalty/db'
import { eq, lt, isNotNull } from 'drizzle-orm'
import { sendToCards } from '@/lib/webpush-internal'
import { NextResponse } from 'next/server'

// Vérifier que c'est bien Vercel qui appelle (pas un utilisateur malveillant)
function verifyCronSecret(req: Request): boolean {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '')
  return secret === process.env.CRON_SECRET
}

export async function GET(req: Request) {
  if (!verifyCronSecret(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const cutoff30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

  // Récupérer tous les programmes actifs
  const activePrograms = await db
    .select({ id: programs.id, merchantId: programs.merchantId })
    .from(programs)

  let totalSent = 0

  for (const program of activePrograms) {
    const programCards = await db
      .select()
      .from(cards)
      .where(eq(cards.programId, program.id))

    // Clients inactifs 30 jours avec push subscription
    const inactiveWithPush = programCards.filter(
      (c) =>
        c.pushSubscription &&
        (!c.lastVisitAt || c.lastVisitAt < cutoff30)
    )

    if (inactiveWithPush.length > 0) {
      const merchant = await db
        .select()
        .from(merchants)
        .where(eq(merchants.id, program.merchantId))
        .then((r) => r[0])

      const result = await sendToCards(inactiveWithPush, {
        title: `${merchant.name} vous manque !`,
        body: 'Vos points fidélité vous attendent. Revenez nous voir !',
      })
      totalSent += result.sent
    }
  }

  return NextResponse.json({ sent: totalSent })
}
```

- [ ] **Step 2 : Extraire `sendToCards` dans un fichier interne**

Créer `apps/dashboard/src/lib/webpush-internal.ts` :

```typescript
import webpush from 'web-push'

webpush.setVapidDetails(
  process.env.VAPID_MAILTO!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export interface PushPayload {
  title: string
  body: string
}

type CardRow = { pushSubscription: string | null }

export async function sendToCards(
  cards: CardRow[],
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  let sent = 0
  let failed = 0

  for (const card of cards) {
    if (!card.pushSubscription) continue
    try {
      await webpush.sendNotification(
        JSON.parse(card.pushSubscription),
        JSON.stringify(payload)
      )
      sent++
    } catch {
      failed++
    }
  }

  return { sent, failed }
}
```

Mettre à jour `apps/dashboard/src/lib/webpush.ts` pour importer `sendToCards` depuis `webpush-internal` au lieu de le redéfinir :

```typescript
import webpush from 'web-push'
import { db, cards, programs } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { sendToCards, type PushPayload } from './webpush-internal'

webpush.setVapidDetails(
  process.env.VAPID_MAILTO!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export type { PushPayload }

export async function sendToAll(
  programId: string,
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  const programCards = await db
    .select()
    .from(cards)
    .where(eq(cards.programId, programId))
  return sendToCards(programCards, payload)
}

export async function sendToInactive(
  programId: string,
  days: number,
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  const programCards = await db
    .select()
    .from(cards)
    .where(eq(cards.programId, programId))
  const inactive = programCards.filter(
    (c) => !c.lastVisitAt || c.lastVisitAt < cutoff
  )
  return sendToCards(inactive, payload)
}
```

- [ ] **Step 3 : Créer `apps/dashboard/vercel.json`**

```json
{
  "crons": [
    {
      "path": "/api/cron/inactive",
      "schedule": "0 8 * * *"
    }
  ]
}
```

Ajouter dans `apps/dashboard/.env.example` :
```
# Secret Vercel Cron (générer avec: openssl rand -hex 32)
CRON_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

- [ ] **Step 4 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/api/cron/ \
        apps/dashboard/src/lib/webpush-internal.ts \
        apps/dashboard/src/lib/webpush.ts \
        apps/dashboard/vercel.json
git commit -m "feat(dashboard): add automated cron for inactive customer notifications"
```

---

## Task 10 : Panneau admin Hugo (gestion marchands + suspension)

**Files:**
- Create: `apps/dashboard/src/app/admin/layout.tsx`
- Create: `apps/dashboard/src/app/admin/merchants/page.tsx`
- Create: `apps/dashboard/src/app/admin/merchants/[id]/page.tsx`
- Create: `apps/dashboard/src/app/admin/merchants/[id]/actions.ts`

- [ ] **Step 1 : Créer `apps/dashboard/src/app/admin/layout.tsx`**

```typescript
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
          <span className="text-red-400 text-sm font-bold uppercase tracking-wider">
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
```

- [ ] **Step 2 : Créer `apps/dashboard/src/app/admin/merchants/page.tsx`**

```typescript
import { db, merchants } from '@loyalty/db'
import { desc } from 'drizzle-orm'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'

const statusColor = {
  trial: 'bg-yellow-500/20 text-yellow-400',
  active: 'bg-green-500/20 text-green-400',
  suspended: 'bg-red-500/20 text-red-400',
}

export default async function AdminMerchantsPage() {
  const allMerchants = await db
    .select()
    .from(merchants)
    .orderBy(desc(merchants.createdAt))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Marchands</h1>
        <span className="text-zinc-400 text-sm">{allMerchants.length} total</span>
      </div>

      <div className="rounded-xl border border-zinc-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-zinc-900 border-b border-zinc-800">
            <tr>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium">Nom</th>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium">Slug</th>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium">Statut</th>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium">Inscrit le</th>
              <th className="text-left px-4 py-3 text-zinc-400 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {allMerchants.map((m) => (
              <tr key={m.id} className="bg-zinc-950 hover:bg-zinc-900/50">
                <td className="px-4 py-3 font-medium text-white">{m.name}</td>
                <td className="px-4 py-3 text-zinc-400 font-mono text-xs">{m.slug}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${statusColor[m.status]}`}
                  >
                    {m.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-400">
                  {new Date(m.createdAt).toLocaleDateString('fr-FR')}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/merchants/${m.id}`}
                    className="text-zinc-400 hover:text-white text-xs underline"
                  >
                    Gérer
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 3 : Créer `apps/dashboard/src/app/admin/merchants/[id]/actions.ts`**

```typescript
'use server'

import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

export async function suspendMerchant(
  merchantId: string,
  formData: FormData
): Promise<void> {
  const reason = formData.get('reason') as string
  await db
    .update(merchants)
    .set({
      status: 'suspended',
      suspendedAt: new Date(),
      suspensionReason: reason || 'Non-paiement',
    })
    .where(eq(merchants.id, merchantId))
  revalidatePath(`/admin/merchants/${merchantId}`)
}

export async function reactivateMerchant(merchantId: string): Promise<void> {
  await db
    .update(merchants)
    .set({
      status: 'active',
      suspendedAt: null,
      suspensionReason: null,
    })
    .where(eq(merchants.id, merchantId))
  revalidatePath(`/admin/merchants/${merchantId}`)
}
```

- [ ] **Step 4 : Créer `apps/dashboard/src/app/admin/merchants/[id]/page.tsx`**

```typescript
import { db, merchants, programs, cards } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { suspendMerchant, reactivateMerchant } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Props {
  params: Promise<{ id: string }>
}

export default async function AdminMerchantDetailPage({ params }: Props) {
  const { id } = await params

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.id, id))
    .then((r) => r[0])

  if (!merchant) notFound()

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.merchantId, id))
    .then((r) => r[0])

  const totalCustomers = program
    ? await db
        .select()
        .from(cards)
        .where(eq(cards.programId, program.id))
        .then((r) => r.length)
    : 0

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">{merchant.name}</h1>
        <p className="text-zinc-400 text-sm mt-1">/{merchant.slug}</p>
      </div>

      {/* Infos */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white">Informations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400">Statut</span>
            <span
              className={
                merchant.status === 'active'
                  ? 'text-green-400'
                  : merchant.status === 'suspended'
                  ? 'text-red-400'
                  : 'text-yellow-400'
              }
            >
              {merchant.status}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Clients inscrits</span>
            <span className="text-white">{totalCustomers}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Inscrit le</span>
            <span className="text-white">
              {new Date(merchant.createdAt).toLocaleDateString('fr-FR')}
            </span>
          </div>
          {merchant.suspensionReason && (
            <div className="flex justify-between">
              <span className="text-zinc-400">Raison suspension</span>
              <span className="text-red-400">{merchant.suspensionReason}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white">Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {merchant.status !== 'suspended' ? (
            <form
              action={suspendMerchant.bind(null, merchant.id)}
              className="space-y-3"
            >
              <div className="space-y-2">
                <Label className="text-zinc-400">Raison (optionnel)</Label>
                <Input
                  name="reason"
                  placeholder="Non-paiement, fraude…"
                  className="bg-zinc-800 border-zinc-700 text-white"
                />
              </div>
              <Button
                type="submit"
                variant="destructive"
                className="w-full"
              >
                Suspendre ce marchand
              </Button>
            </form>
          ) : (
            <form action={reactivateMerchant.bind(null, merchant.id)}>
              <Button
                type="submit"
                className="w-full bg-green-700 hover:bg-green-600"
              >
                Réactiver ce marchand
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 5 : Définir le rôle admin sur ton compte Clerk**

Dans le Clerk Dashboard → Users → ton compte → Metadata (public) → ajouter :
```json
{ "role": "admin" }
```

- [ ] **Step 6 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/admin/
git commit -m "feat(dashboard): add admin panel with merchant suspension"
```

---

## Task 11 : Onboarding marchand (création du compte)

**Files:**
- Create: `apps/dashboard/src/app/onboarding/page.tsx`
- Create: `apps/dashboard/src/app/onboarding/actions.ts`

- [ ] **Step 1 : Créer `apps/dashboard/src/app/onboarding/actions.ts`**

```typescript
'use server'

import { auth } from '@clerk/nextjs/server'
import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'

export async function createMerchant(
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

  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 jours

  await db.insert(merchants).values({
    name,
    slug,
    clerkUserId: userId,
    trialEndsAt,
  })

  redirect('/dashboard')
}
```

- [ ] **Step 2 : Créer `apps/dashboard/src/app/onboarding/page.tsx`**

```typescript
'use client'

import { useActionState } from 'react'
import { createMerchant } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function OnboardingPage() {
  const [state, action, pending] = useActionState(createMerchant, undefined)

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-8">
      <Card className="w-full max-w-md bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white text-xl">
            Configurer votre restaurant
          </CardTitle>
          <p className="text-zinc-400 text-sm">
            14 jours d&apos;essai gratuit, sans engagement.
          </p>
        </CardHeader>
        <CardContent>
          <form action={action} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-zinc-400">Nom du restaurant</Label>
              <Input
                name="name"
                placeholder="Burger du Coin"
                className="bg-zinc-800 border-zinc-700 text-white"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Identifiant unique (slug)</Label>
              <Input
                name="slug"
                placeholder="burger-du-coin"
                className="bg-zinc-800 border-zinc-700 text-white font-mono"
                required
              />
              <p className="text-xs text-zinc-500">
                Votre carte sera accessible sur :{' '}
                <span className="text-zinc-300">card.fidelitepro.com/burger-du-coin</span>
              </p>
            </div>

            {state?.error && (
              <p className="text-sm text-red-400">{state.error}</p>
            )}

            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Création…' : 'Créer mon programme'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 3 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/onboarding/
git commit -m "feat(dashboard): add merchant onboarding page"
```

---

## Task 12 : Vérification finale end-to-end

- [ ] **Step 1 : Build complet**

```bash
cd C:/Users/hugod/loyalty-platform
npx turbo build
```

Expected : Les deux apps buildent sans erreur TypeScript.

- [ ] **Step 2 : Test du flux complet en dev**

```bash
npm run dev
```

Scénario de test :
1. http://localhost:3000/sign-up → Créer un compte marchand
2. → Redirigé vers `/onboarding` → Créer le restaurant "Test Burger" / slug `test-burger`
3. → Dashboard avec stats à zéro
4. `/dashboard/program` → Configurer "Tampons, 5 requis"
5. → Ajouter récompense "Café offert" (0 pts)
6. `/dashboard/appearance` → Choisir une couleur
7. `/dashboard/scanner` → Créer un caissier "Marie"
8. http://localhost:3001/test-burger → Entrer un numéro → OTP → Carte QR affichée
9. http://localhost:3000/scan/<token> → Scanner le QR → Valider
10. Vérifier que la carte se met à jour après 3 secondes

- [ ] **Step 3 : Test admin**

1. Aller sur Clerk Dashboard → Ajouter `{"role": "admin"}` sur ton compte
2. Se connecter sur http://localhost:3000
3. http://localhost:3000/admin/merchants → Liste tous les marchands
4. Cliquer "Gérer" → "Suspendre"
5. http://localhost:3001/test-burger → Doit afficher "Programme indisponible"

- [ ] **Step 4 : Commit final**

```bash
cd C:/Users/hugod/loyalty-platform
git add .
git commit -m "feat: complete loyalty platform MVP (Plans 1+2+3)"
```

---

## ✅ Fin du Plan 3 — MVP Complet

À ce stade, la plateforme est complète :

| Fonctionnalité | Status |
|---|---|
| Monorepo Turborepo | ✓ Plan 1 |
| Schéma DB Neon/Drizzle | ✓ Plan 1 |
| Auth Clerk marchands | ✓ Plan 1 |
| Onboarding marchand | ✓ Plan 3 |
| Carte client PWA + QR | ✓ Plan 2 |
| OTP SMS Twilio | ✓ Plan 2 |
| Scanner caissier (caméra) | ✓ Plan 2 |
| Validation points/tampons | ✓ Plan 2 |
| Échange récompense | ✓ Plan 2 |
| Dashboard stats | ✓ Plan 3 |
| Config programme | ✓ Plan 3 |
| Upload logo (Vercel Blob) | ✓ Plan 3 |
| Gestion caissiers | ✓ Plan 3 |
| Notifications Web Push | ✓ Plan 3 |
| Cron clients inactifs | ✓ Plan 3 |
| Admin Hugo (suspension) | ✓ Plan 3 |

**Prochaine étape :** déploiement Vercel (2 projets), puis Phase 2 (Apple Wallet, POS, parrainage).
