# Plan 2 — Flux Core (Carte Client + Scanner Caissier)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implémenter le flux complet client (inscription par SMS OTP → carte avec QR code) et le flux caissier (scan QR → validation points → échange récompense).

**Architecture:** Server Actions Next.js 16 pour toutes les mutations. OTP stocké en DB (table `otp_codes`, expiration 10 min). Identification client via cookie UUID après vérification OTP. Scanner caissier = page Client Component qui utilise `html5-qrcode` pour scanner via caméra, puis appelle une Server Action pour créditer les points. Polling toutes les 3 secondes sur la page carte pour détecter les mises à jour.

**Tech Stack:** Next.js 16 Server Actions, Twilio (SMS OTP), react-qr-code, html5-qrcode, drizzle-orm, crypto.subtle (hash SHA-256 natif).

**Prérequis :** Plan 1 complété. DB migrée. `.env.local` rempli.

---

## Task 1 : Ajouter la table otp_codes + migration

**Files:**
- Modify: `packages/db/src/schema.ts`
- Run: migration

- [ ] **Step 1 : Ajouter la table `otpCodes` dans `packages/db/src/schema.ts`**

Ajouter à la fin du fichier (après `transactions`) :

```typescript
export const otpCodes = pgTable('otp_codes', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  phoneHash: text('phone_hash').notNull(),
  code: text('code').notNull(),               // 6 chiffres
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export type OtpCode = typeof otpCodes.$inferSelect
export type InsertOtpCode = typeof otpCodes.$inferInsert
```

- [ ] **Step 2 : Générer et appliquer la migration**

```bash
cd C:/Users/hugod/loyalty-platform/packages/db
npx drizzle-kit generate
npx drizzle-kit migrate
```

Expected : Nouveau fichier dans `migrations/`, table `otp_codes` créée dans Neon.

- [ ] **Step 3 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add packages/db/src/schema.ts packages/db/migrations/
git commit -m "feat(db): add otp_codes table for SMS verification"
```

---

## Task 2 : Installer Twilio + utilitaires

**Files:**
- Modify: `apps/card/package.json`
- Create: `apps/card/src/lib/otp.ts`
- Create: `apps/card/src/lib/hash.ts`

- [ ] **Step 1 : Ajouter Twilio dans `apps/card/package.json`**

Dans `"dependencies"`, ajouter :
```json
"twilio": "^5.0.0",
"web-push": "^3.6.7"
```

Dans `"devDependencies"`, ajouter :
```json
"@types/web-push": "^3.6.3"
```

- [ ] **Step 2 : Ajouter les variables Twilio dans `apps/card/.env.example`**

Ajouter à la fin du fichier :
```
# Twilio SMS (OTP inscription)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxx
TWILIO_PHONE_NUMBER=+1XXXXXXXXXX

# Web Push VAPID (générer avec: npx web-push generate-vapid-keys)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=xxxxxxxxxx
VAPID_PRIVATE_KEY=xxxxxxxxxx
VAPID_MAILTO=mailto:contact@fidelitepro.com
```

Ajouter les mêmes variables dans `apps/card/.env.local`.

- [ ] **Step 3 : Créer `apps/card/src/lib/hash.ts`**

```typescript
/**
 * Hash SHA-256 d'un numéro de téléphone normalisé.
 * Utilise crypto.subtle (Web Crypto API — disponible en Next.js edge/node).
 */
export async function hashPhone(phone: string): Promise<string> {
  const normalized = phone.replace(/\D/g, '') // garde seulement les chiffres
  const encoded = new TextEncoder().encode(normalized)
  const buffer = await crypto.subtle.digest('SHA-256', encoded)
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
```

- [ ] **Step 4 : Créer `apps/card/src/lib/otp.ts`**

```typescript
import { db, otpCodes } from '@loyalty/db'
import { eq, and, gt, isNull } from 'drizzle-orm'
import twilio from 'twilio'

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID!,
  process.env.TWILIO_AUTH_TOKEN!
)

/** Génère un code OTP à 6 chiffres */
function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/** Envoie un SMS OTP et stocke le code en DB */
export async function sendOtp(phoneHash: string, phoneE164: string): Promise<void> {
  const code = generateCode()
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

  await db.insert(otpCodes).values({
    phoneHash,
    code,
    expiresAt,
  })

  await client.messages.create({
    body: `Votre code de vérification : ${code}. Valable 10 minutes.`,
    from: process.env.TWILIO_PHONE_NUMBER!,
    to: phoneE164,
  })
}

/** Vérifie un code OTP. Retourne true si valide, false sinon. */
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

  // Marquer comme utilisé
  await db
    .update(otpCodes)
    .set({ usedAt: now })
    .where(eq(otpCodes.id, record.id))

  return true
}
```

- [ ] **Step 5 : Installer les nouvelles dépendances**

```bash
cd C:/Users/hugod/loyalty-platform
npm install
```

- [ ] **Step 6 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/card/src/lib/ apps/card/package.json apps/card/.env.example
git commit -m "feat(card): add Twilio OTP lib and phone hash utility"
```

---

## Task 3 : Page d'inscription client (saisie du téléphone)

**Files:**
- Create: `apps/card/src/app/[slug]/page.tsx` (remplace le placeholder)
- Create: `apps/card/src/app/[slug]/actions.ts`
- Create: `apps/card/src/components/phone-form.tsx`

- [ ] **Step 1 : Créer `apps/card/src/app/[slug]/actions.ts`**

```typescript
'use server'

import { db, merchants, programs, customers, cards, otpCodes } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { hashPhone } from '@/lib/hash'
import { sendOtp, verifyOtp } from '@/lib/otp'

/** Étape 1 : Le client soumet son numéro → on envoie le SMS OTP */
export async function submitPhone(
  slug: string,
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

  // Stocker le hash en cookie de session pour l'étape de vérification
  const cookieStore = await cookies()
  cookieStore.set('otp_phone_hash', phoneHash, {
    httpOnly: true,
    maxAge: 600, // 10 minutes
    path: '/',
  })

  redirect(`/${slug}/verify`)
}

/** Étape 2 : Le client soumet le code OTP → on crée/retrouve sa carte */
export async function submitOtp(
  slug: string,
  formData: FormData
): Promise<{ error?: string }> {
  const code = (formData.get('code') as string)?.trim()
  const cookieStore = await cookies()
  const phoneHash = cookieStore.get('otp_phone_hash')?.value

  if (!phoneHash) {
    return { error: 'Session expirée. Recommencez.' }
  }

  const valid = await verifyOtp(phoneHash, code)
  if (!valid) {
    return { error: 'Code invalide ou expiré.' }
  }

  // Trouver ou créer le client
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

  // Trouver le programme du marchand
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

  // Trouver ou créer la carte du client pour ce programme
  let card = await db
    .select()
    .from(cards)
    .where(eq(cards.customerId, customer.id))
    .then((rows) => rows.find((c) => c.programId === program.id))

  if (!card) {
    const expiresAt = program.expiryDays
      ? new Date(Date.now() + program.expiryDays * 24 * 60 * 60 * 1000)
      : null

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

  // Poser le cookie d'identification client (cardId)
  cookieStore.set('card_id', card.id, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365, // 1 an
    path: '/',
  })
  cookieStore.delete('otp_phone_hash')

  redirect(`/${slug}`)
}
```

- [ ] **Step 2 : Créer `apps/card/src/components/phone-form.tsx`**

```typescript
'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { submitPhone } from '@/app/[slug]/actions'

interface Props {
  slug: string
  primaryColor: string
  merchantName: string
}

export function PhoneForm({ slug, primaryColor, merchantName }: Props) {
  const boundAction = submitPhone.bind(null, slug)
  const [state, action, pending] = useActionState(boundAction, undefined)

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">{merchantName}</h1>
          <p className="mt-2 text-sm text-white/70">
            Entrez votre numéro pour accéder à votre carte de fidélité
          </p>
        </div>

        <form action={action} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-white/80">
              Numéro de téléphone
            </Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              placeholder="06 12 34 56 78"
              className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
              required
            />
          </div>

          {state?.error && (
            <p className="text-sm text-red-400">{state.error}</p>
          )}

          <Button
            type="submit"
            disabled={pending}
            className="w-full"
            style={{ backgroundColor: primaryColor }}
          >
            {pending ? 'Envoi…' : 'Recevoir le code'}
          </Button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 3 : Remplacer `apps/card/src/app/[slug]/page.tsx`**

```typescript
import { db, merchants, programs, cards, customers } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { PhoneForm } from '@/components/phone-form'
import { CardView } from '@/components/card-view'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function CardPage({ params }: Props) {
  const { slug } = await params

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.slug, slug))
    .then((r) => r[0])

  if (!merchant) notFound()

  if (merchant.status === 'suspended') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-900 p-8">
        <p className="text-center text-white/60">
          Ce programme de fidélité est temporairement indisponible.
        </p>
      </div>
    )
  }

  // Vérifier si le client est déjà identifié
  const cookieStore = await cookies()
  const cardId = cookieStore.get('card_id')?.value

  if (cardId) {
    const card = await db
      .select()
      .from(cards)
      .where(eq(cards.id, cardId))
      .then((r) => r[0])

    const program = card
      ? await db
          .select()
          .from(programs)
          .where(eq(programs.merchantId, merchant.id))
          .then((r) => r[0])
      : null

    if (card && program) {
      return (
        <CardView
          card={card}
          merchant={merchant}
          program={program}
          slug={slug}
        />
      )
    }
  }

  // Pas encore identifié → formulaire téléphone
  return (
    <div style={{ backgroundColor: merchant.primaryColor + '22', minHeight: '100vh' }}>
      <PhoneForm
        slug={slug}
        primaryColor={merchant.primaryColor}
        merchantName={merchant.name}
      />
    </div>
  )
}
```

- [ ] **Step 4 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/card/src/app/[slug]/ apps/card/src/components/phone-form.tsx
git commit -m "feat(card): add phone number submission with OTP send"
```

---

## Task 4 : Page de vérification OTP

**Files:**
- Create: `apps/card/src/app/[slug]/verify/page.tsx`
- Create: `apps/card/src/components/otp-form.tsx`

- [ ] **Step 1 : Créer `apps/card/src/components/otp-form.tsx`**

```typescript
'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { submitOtp } from '@/app/[slug]/actions'

interface Props {
  slug: string
  primaryColor: string
}

export function OtpForm({ slug, primaryColor }: Props) {
  const boundAction = submitOtp.bind(null, slug)
  const [state, action, pending] = useActionState(boundAction, undefined)

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">Code reçu par SMS</h1>
          <p className="mt-2 text-sm text-white/70">
            Entrez le code à 6 chiffres envoyé sur votre téléphone
          </p>
        </div>

        <form action={action} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code" className="text-white/80">
              Code de vérification
            </Label>
            <Input
              id="code"
              name="code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              className="text-center text-2xl tracking-widest bg-white/10 border-white/20 text-white placeholder:text-white/30"
              required
            />
          </div>

          {state?.error && (
            <p className="text-sm text-red-400">{state.error}</p>
          )}

          <Button
            type="submit"
            disabled={pending}
            className="w-full"
            style={{ backgroundColor: primaryColor }}
          >
            {pending ? 'Vérification…' : 'Valider'}
          </Button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 2 : Créer `apps/card/src/app/[slug]/verify/page.tsx`**

```typescript
import { db, merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { OtpForm } from '@/components/otp-form'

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
```

- [ ] **Step 3 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/card/src/app/[slug]/verify/ apps/card/src/components/otp-form.tsx
git commit -m "feat(card): add OTP verification page"
```

---

## Task 5 : Affichage de la carte (QR code + points)

**Files:**
- Create: `apps/card/src/components/card-view.tsx`
- Create: `apps/card/src/app/api/card/[cardId]/route.ts`

- [ ] **Step 1 : Créer `apps/card/src/app/api/card/[cardId]/route.ts`**

Endpoint de polling : retourne les données fraîches de la carte.

```typescript
import { db, cards, programs } from '@loyalty/db'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ cardId: string }> }
) {
  const { cardId } = await params

  const card = await db
    .select()
    .from(cards)
    .where(eq(cards.id, cardId))
    .then((r) => r[0])

  if (!card) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.id, card.programId))
    .then((r) => r[0])

  return NextResponse.json({
    pointsBalance: card.pointsBalance,
    stampsCount: card.stampsCount,
    qrToken: card.qrToken,
    stampsRequired: program.stampsRequired,
    pointsPerVisit: program.pointsPerVisit,
    programType: program.type,
  })
}
```

- [ ] **Step 2 : Créer `apps/card/src/components/card-view.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import QRCode from 'react-qr-code'
import type { Card, Merchant, Program } from '@loyalty/db'

interface CardData {
  pointsBalance: number
  stampsCount: number
  qrToken: string
  stampsRequired: number | null
  pointsPerVisit: number | null
  programType: string
}

interface Props {
  card: Card
  merchant: Merchant
  program: Program
  slug: string
}

export function CardView({ card, merchant, program, slug }: Props) {
  const [data, setData] = useState<CardData>({
    pointsBalance: card.pointsBalance,
    stampsCount: card.stampsCount,
    qrToken: card.qrToken,
    stampsRequired: program.stampsRequired,
    pointsPerVisit: program.pointsPerVisit,
    programType: program.type,
  })

  // Polling toutes les 3 secondes pour détecter les points ajoutés
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/card/${card.id}`)
        if (res.ok) {
          const fresh = await res.json()
          setData(fresh)
        }
      } catch {
        // Ignorer les erreurs réseau
      }
    }, 3000)

    return () => clearInterval(interval)
  }, [card.id])

  const progress =
    data.programType === 'stamps' && data.stampsRequired
      ? (data.stampsCount % data.stampsRequired) / data.stampsRequired
      : 0

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: merchant.primaryColor }}
    >
      {/* Header */}
      <div className="flex items-center gap-4 p-6">
        {merchant.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={merchant.logoUrl}
            alt={merchant.name}
            className="h-12 w-12 rounded-full object-cover"
          />
        )}
        <div>
          <h1 className="text-xl font-bold text-white">{merchant.name}</h1>
          <p className="text-sm text-white/70">Carte de fidélité</p>
        </div>
      </div>

      {/* Solde */}
      <div className="px-6">
        {data.programType === 'stamps' ? (
          <div className="space-y-2">
            <p className="text-4xl font-bold text-white">
              {data.stampsCount % (data.stampsRequired ?? 10)}{' '}
              <span className="text-xl font-normal text-white/70">
                / {data.stampsRequired} tampons
              </span>
            </p>
            <div className="h-3 rounded-full bg-white/20">
              <div
                className="h-3 rounded-full bg-white transition-all duration-500"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <p className="text-5xl font-bold text-white">
            {data.pointsBalance}
            <span className="ml-2 text-xl font-normal text-white/70">points</span>
          </p>
        )}
      </div>

      {/* QR Code */}
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <div className="rounded-2xl bg-white p-4 shadow-xl">
          <QRCode
            value={data.qrToken}
            size={200}
            bgColor="white"
            fgColor="#000000"
          />
        </div>
        <p className="text-center text-sm text-white/60">
          Montrez ce QR code au caissier
        </p>
      </div>

      {/* Message de bienvenue / programme */}
      {program.welcomeMessage && (
        <div className="p-6 pt-0">
          <p className="text-center text-sm text-white/50">
            {program.welcomeMessage}
          </p>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/card/src/components/card-view.tsx apps/card/src/app/api/
git commit -m "feat(card): add card display with QR code and real-time polling"
```

---

## Task 6 : Interface scanner caissier

**Files:**
- Create: `apps/dashboard/src/app/scan/[token]/page.tsx`
- Create: `apps/dashboard/src/components/scanner.tsx`
- Create: `apps/dashboard/src/app/scan/[token]/actions.ts`

- [ ] **Step 1 : Ajouter `html5-qrcode` dans `apps/dashboard/package.json`**

Dans `"dependencies"`, ajouter :
```json
"html5-qrcode": "^2.3.8"
```

Puis :
```bash
cd C:/Users/hugod/loyalty-platform
npm install
```

- [ ] **Step 2 : Créer `apps/dashboard/src/app/scan/[token]/actions.ts`**

```typescript
'use server'

import {
  db,
  cashiers,
  cards,
  programs,
  rewards,
  merchants,
  transactions,
  customers,
} from '@loyalty/db'
import { eq, and } from 'drizzle-orm'

export interface CardInfo {
  cardId: string
  pointsBalance: number
  stampsCount: number
  programType: string
  stampsRequired: number | null
  merchantName: string
  availableRewards: Array<{ id: string; name: string; pointsRequired: number }>
}

/** Vérifie le scanner_token et retourne les infos du caissier */
export async function getCashierByToken(
  token: string
): Promise<{ cashierId: string; merchantId: string } | null> {
  const cashier = await db
    .select()
    .from(cashiers)
    .where(eq(cashiers.scannerToken, token))
    .then((r) => r[0])

  if (!cashier) return null
  return { cashierId: cashier.id, merchantId: cashier.merchantId }
}

/** Retrouve une carte par son qrToken et vérifie qu'elle appartient au bon marchand */
export async function getCardByQrToken(
  qrToken: string,
  merchantId: string
): Promise<CardInfo | null> {
  const card = await db
    .select()
    .from(cards)
    .where(eq(cards.qrToken, qrToken))
    .then((r) => r[0])

  if (!card) return null

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.id, card.programId))
    .then((r) => r[0])

  if (!program || program.merchantId !== merchantId) return null

  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.id, merchantId))
    .then((r) => r[0])

  const availableRewards = await db
    .select()
    .from(rewards)
    .where(eq(rewards.programId, program.id))

  return {
    cardId: card.id,
    pointsBalance: card.pointsBalance,
    stampsCount: card.stampsCount,
    programType: program.type,
    stampsRequired: program.stampsRequired,
    merchantName: merchant.name,
    availableRewards: availableRewards.filter(
      (r) => r.pointsRequired <= card.pointsBalance
    ),
  }
}

/** Crédite des points sur une carte */
export async function creditPoints(
  cardId: string,
  cashierId: string,
  amountPaid: number | null
): Promise<{ newBalance: number }> {
  const card = await db
    .select()
    .from(cards)
    .where(eq(cards.id, cardId))
    .then((r) => r[0])

  const program = await db
    .select()
    .from(programs)
    .where(eq(programs.id, card.programId))
    .then((r) => r[0])

  let pointsDelta: number
  let stampsCountDelta = 0

  if (program.type === 'stamps') {
    stampsCountDelta = 1
    pointsDelta = 0
  } else if (program.type === 'points_amount' && amountPaid) {
    pointsDelta = Math.floor(amountPaid * (program.pointsPerEuro ?? 1))
  } else {
    pointsDelta = program.pointsPerVisit ?? 10
  }

  const newBalance = card.pointsBalance + pointsDelta
  const newStamps = card.stampsCount + stampsCountDelta

  await db
    .update(cards)
    .set({
      pointsBalance: newBalance,
      stampsCount: newStamps,
      lastVisitAt: new Date(),
    })
    .where(eq(cards.id, cardId))

  await db.insert(transactions).values({
    cardId,
    cashierId,
    type: 'earn',
    pointsDelta: pointsDelta + stampsCountDelta,
    amountPaid: amountPaid ? amountPaid * 100 : null,
  })

  return { newBalance }
}

/** Échange une récompense */
export async function redeemReward(
  cardId: string,
  cashierId: string,
  rewardId: string
): Promise<{ success: boolean; error?: string }> {
  const card = await db
    .select()
    .from(cards)
    .where(eq(cards.id, cardId))
    .then((r) => r[0])

  const reward = await db
    .select()
    .from(rewards)
    .where(eq(rewards.id, rewardId))
    .then((r) => r[0])

  if (!reward) return { success: false, error: 'Récompense introuvable.' }
  if (card.pointsBalance < reward.pointsRequired) {
    return { success: false, error: 'Solde insuffisant.' }
  }

  const newBalance = card.pointsBalance - reward.pointsRequired

  // Régénérer le QR token (anti-fraude)
  const newQrToken = crypto.randomUUID()

  await db
    .update(cards)
    .set({ pointsBalance: newBalance, qrToken: newQrToken })
    .where(eq(cards.id, cardId))

  await db.insert(transactions).values({
    cardId,
    cashierId,
    type: 'redeem',
    pointsDelta: -reward.pointsRequired,
    note: `Récompense : ${reward.name}`,
  })

  return { success: true }
}
```

- [ ] **Step 3 : Créer `apps/dashboard/src/components/scanner.tsx`**

```typescript
'use client'

import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  getCardByQrToken,
  creditPoints,
  redeemReward,
  type CardInfo,
} from '@/app/scan/[token]/actions'

interface Props {
  cashierId: string
  merchantId: string
}

type ScanState = 'scanning' | 'card_found' | 'success' | 'error'

export function Scanner({ cashierId, merchantId }: Props) {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const [state, setState] = useState<ScanState>('scanning')
  const [cardInfo, setCardInfo] = useState<CardInfo | null>(null)
  const [amountPaid, setAmountPaid] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const scanner = new Html5Qrcode('qr-reader')
    scannerRef.current = scanner

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          await scanner.stop()
          const info = await getCardByQrToken(decodedText, merchantId)
          if (info) {
            setCardInfo(info)
            setState('card_found')
          } else {
            setMessage('QR code non reconnu pour ce restaurant.')
            setState('error')
          }
        },
        undefined
      )
      .catch((err) => {
        setMessage(`Impossible d'accéder à la caméra : ${err}`)
        setState('error')
      })

    return () => {
      scanner.stop().catch(() => {})
    }
  }, [merchantId])

  async function handleCredit() {
    if (!cardInfo) return
    setLoading(true)
    const amount = amountPaid ? parseFloat(amountPaid) : null
    const result = await creditPoints(cardInfo.cardId, cashierId, amount)
    setMessage(
      `✓ Points crédités ! Nouveau solde : ${result.newBalance} points`
    )
    setState('success')
    setLoading(false)
  }

  async function handleRedeem(rewardId: string, rewardName: string) {
    if (!cardInfo) return
    setLoading(true)
    const result = await redeemReward(cardInfo.cardId, cashierId, rewardId)
    if (result.success) {
      setMessage(`✓ Récompense "${rewardName}" échangée !`)
      setState('success')
    } else {
      setMessage(result.error ?? 'Erreur.')
      setState('error')
    }
    setLoading(false)
  }

  function reset() {
    setCardInfo(null)
    setAmountPaid('')
    setMessage('')
    setState('scanning')
    // Redémarrer le scanner
    window.location.reload()
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-zinc-900 p-6 text-white">
      <h1 className="mb-6 text-xl font-bold">Scanner client</h1>

      {state === 'scanning' && (
        <div className="w-full max-w-sm">
          <div id="qr-reader" className="overflow-hidden rounded-xl" />
          <p className="mt-4 text-center text-sm text-white/60">
            Scannez le QR code du client
          </p>
        </div>
      )}

      {state === 'card_found' && cardInfo && (
        <div className="w-full max-w-sm space-y-6">
          <div className="rounded-xl bg-zinc-800 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/60">Solde</span>
              <span className="text-2xl font-bold">
                {cardInfo.programType === 'stamps'
                  ? `${cardInfo.stampsCount} tampons`
                  : `${cardInfo.pointsBalance} pts`}
              </span>
            </div>
          </div>

          {cardInfo.programType === 'points_amount' && (
            <div className="space-y-2">
              <label className="text-sm text-white/70">
                Montant payé (€) — optionnel
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="Ex: 12.50"
                className="bg-zinc-800 border-zinc-700 text-white"
              />
            </div>
          )}

          <Button
            onClick={handleCredit}
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700"
          >
            {loading ? '…' : '✓ Valider la visite'}
          </Button>

          {cardInfo.availableRewards.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-white/60">Récompenses disponibles</p>
              {cardInfo.availableRewards.map((reward) => (
                <Button
                  key={reward.id}
                  onClick={() => handleRedeem(reward.id, reward.name)}
                  disabled={loading}
                  variant="outline"
                  className="w-full border-zinc-600 text-white"
                >
                  {reward.name} ({reward.pointsRequired} pts)
                </Button>
              ))}
            </div>
          )}

          <Button
            variant="ghost"
            onClick={reset}
            className="w-full text-white/40"
          >
            Annuler
          </Button>
        </div>
      )}

      {(state === 'success' || state === 'error') && (
        <div className="w-full max-w-sm space-y-4 text-center">
          <p
            className={`text-lg font-medium ${
              state === 'success' ? 'text-green-400' : 'text-red-400'
            }`}
          >
            {message}
          </p>
          <Button onClick={reset} className="w-full">
            Scanner un autre client
          </Button>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4 : Créer `apps/dashboard/src/app/scan/[token]/page.tsx`**

```typescript
import { getCashierByToken } from './actions'
import { Scanner } from '@/components/scanner'
import { notFound } from 'next/navigation'

interface Props {
  params: Promise<{ token: string }>
}

export default async function ScanPage({ params }: Props) {
  const { token } = await params
  const cashier = await getCashierByToken(token)

  if (!cashier) notFound()

  return (
    <Scanner
      cashierId={cashier.cashierId}
      merchantId={cashier.merchantId}
    />
  )
}
```

- [ ] **Step 5 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/app/scan/ apps/dashboard/src/components/scanner.tsx
git commit -m "feat(dashboard): add QR scanner interface for cashiers"
```

---

## Task 7 : Vérifier le flow complet end-to-end

- [ ] **Step 1 : Insérer un marchand test + caissier test en DB**

```bash
cd packages/db
npx drizzle-kit studio
```

Dans Drizzle Studio (http://localhost:4983), insérer manuellement :

**Table `merchants` :**
```
slug: "test-burger"
name: "Test Burger"
primaryColor: "#7c3aed"
secondaryColor: "#ffffff"
clerkUserId: "test-user-id-placeholder"
status: "active"
```

**Table `programs`** (après avoir noté l'id du marchand créé) :
```
merchantId: <id du merchant>
type: "stamps"
stampsRequired: 5
welcomeMessage: "Bienvenue !"
```

**Table `cashiers`** (après avoir noté l'id du marchand) :
```
merchantId: <id du merchant>
name: "Caissier Test"
```
→ Noter le `scannerToken` généré automatiquement.

**Table `rewards`** (après avoir noté l'id du programme) :
```
programId: <id du programme>
name: "Café offert"
pointsRequired: 0
```

- [ ] **Step 2 : Démarrer les deux apps**

```bash
cd C:/Users/hugod/loyalty-platform
npm run dev
```

- [ ] **Step 3 : Tester le flux client**

1. Ouvrir http://localhost:3001/test-burger
2. Entrer un numéro de téléphone valide
3. Vérifier que le SMS OTP arrive (Twilio)
4. Entrer le code → carte affichée avec QR code

- [ ] **Step 4 : Tester le scanner**

1. Ouvrir http://localhost:3000/scan/<scannerToken>
2. Scanner le QR code affiché sur la carte client (ou utiliser la caméra)
3. Cliquer "Valider la visite"
4. Vérifier que la carte client se met à jour après quelques secondes (polling)

- [ ] **Step 5 : Commit final**

```bash
cd C:/Users/hugod/loyalty-platform
git add .
git commit -m "feat: core loyalty flow complete (card + scanner + point validation)"
```

---

## ✅ Fin du Plan 2

À ce stade :
- Inscription client par SMS OTP ✓
- Carte PWA avec QR code et jauge de progression ✓
- Scanner caissier via caméra ✓
- Validation de points (visite, montant, tampons) ✓
- Échange de récompense avec régénération du QR ✓
- Mise à jour temps réel par polling ✓

**Plan 3** implémentera le dashboard marchand complet + notifications + admin Hugo.
