# Plan 1 — Infrastructure (Monorepo, DB, Auth)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffolde le monorepo Turborepo complet avec les deux apps Next.js 16, le schéma Drizzle/Neon, et l'auth Clerk sur le dashboard.

**Architecture:** Turborepo monorepo npm avec `apps/dashboard` (Next.js 16 + Clerk) et `apps/card` (Next.js 16 sans auth), plus `packages/db` (Drizzle + Neon) et `packages/config` (tsconfig partagé). Les deux apps importent `@loyalty/db` pour accéder à la base de données.

**Tech Stack:** Turborepo, Next.js 16.1.6, React 19, Clerk v6, Drizzle ORM, Neon Postgres, shadcn/ui, Tailwind v4, TypeScript 5, npm workspaces.

**Répertoire de travail:** `C:/Users/hugod/loyalty-platform/` (déjà créé avec le spec)

---

## Task 1 : Monorepo root

**Files:**
- Create: `package.json`
- Create: `turbo.json`
- Create: `.gitignore`
- Create: `.npmrc`

- [ ] **Step 1 : Créer le `package.json` racine**

```json
{
  "name": "loyalty-platform",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "build": "turbo build",
    "dev": "turbo dev",
    "lint": "turbo lint",
    "db:generate": "turbo db:generate",
    "db:migrate": "turbo db:migrate",
    "db:push": "turbo db:push",
    "db:studio": "turbo db:studio"
  },
  "devDependencies": {
    "turbo": "latest"
  }
}
```

Créer à `C:/Users/hugod/loyalty-platform/package.json`

- [ ] **Step 2 : Créer `turbo.json`**

```json
{
  "$schema": "https://turborepo.dev/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "db:generate": {
      "cache": false
    },
    "db:migrate": {
      "cache": false
    },
    "db:push": {
      "cache": false
    },
    "db:studio": {
      "cache": false,
      "persistent": true
    }
  }
}
```

Créer à `C:/Users/hugod/loyalty-platform/turbo.json`

- [ ] **Step 3 : Créer `.gitignore`**

```
# Dependencies
node_modules
.pnp
.pnp.js

# Build outputs
.next/
out/
dist/
build/

# Env files
.env
.env.local
.env.*.local

# Turbo
.turbo

# Misc
.DS_Store
*.pem
.vercel
```

Créer à `C:/Users/hugod/loyalty-platform/.gitignore`

- [ ] **Step 4 : Créer `.npmrc`**

```
legacy-peer-deps=true
```

Créer à `C:/Users/hugod/loyalty-platform/.npmrc`

- [ ] **Step 5 : Créer les dossiers vides**

```bash
cd C:/Users/hugod/loyalty-platform
mkdir -p apps/dashboard apps/card packages/db packages/config
```

- [ ] **Step 6 : Installer turbo**

```bash
cd C:/Users/hugod/loyalty-platform
npm install
```

Expected : `node_modules/` créé à la racine, `turbo` disponible.

- [ ] **Step 7 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git init
git add package.json turbo.json .gitignore .npmrc
git commit -m "chore: initialize turborepo monorepo"
```

---

## Task 2 : packages/config — TypeScript partagé

**Files:**
- Create: `packages/config/package.json`
- Create: `packages/config/tsconfig.base.json`

- [ ] **Step 1 : Créer `packages/config/package.json`**

```json
{
  "name": "@loyalty/config",
  "version": "0.0.1",
  "private": true,
  "exports": {
    "./tsconfig": "./tsconfig.base.json"
  }
}
```

- [ ] **Step 2 : Créer `packages/config/tsconfig.base.json`**

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["ES2017", "DOM", "DOM.Iterable"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }]
  },
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add packages/config/
git commit -m "chore: add shared typescript config package"
```

---

## Task 3 : packages/db — Schéma Drizzle + connexion Neon

**Files:**
- Create: `packages/db/package.json`
- Create: `packages/db/tsconfig.json`
- Create: `packages/db/drizzle.config.ts`
- Create: `packages/db/src/schema.ts`
- Create: `packages/db/src/index.ts`
- Create: `packages/db/.env.example`

- [ ] **Step 1 : Créer `packages/db/package.json`**

```json
{
  "name": "@loyalty/db",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio"
  },
  "exports": {
    ".": "./src/index.ts"
  },
  "dependencies": {
    "drizzle-orm": "^0.39.0",
    "@neondatabase/serverless": "^0.10.0"
  },
  "devDependencies": {
    "@loyalty/config": "*",
    "drizzle-kit": "^0.30.0",
    "dotenv": "^16.0.0",
    "typescript": "^5"
  }
}
```

- [ ] **Step 2 : Créer `packages/db/tsconfig.json`**

```json
{
  "extends": "@loyalty/config/tsconfig",
  "compilerOptions": {
    "outDir": "dist"
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3 : Créer `packages/db/drizzle.config.ts`**

```typescript
import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

config({ path: '.env.local' })

export default defineConfig({
  schema: './src/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
```

- [ ] **Step 4 : Créer `packages/db/src/schema.ts`** — schéma complet

```typescript
import {
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

// ─── Enums ───────────────────────────────────────────────────────────────────

export const merchantStatusEnum = pgEnum('merchant_status', [
  'trial',
  'active',
  'suspended',
])

export const programTypeEnum = pgEnum('program_type', [
  'points_visit',
  'points_amount',
  'stamps',
  'cashback',
])

export const transactionTypeEnum = pgEnum('transaction_type', [
  'earn',
  'redeem',
  'expire',
])

// ─── Tables ──────────────────────────────────────────────────────────────────

export const merchants = pgTable('merchants', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  logoUrl: text('logo_url'),
  primaryColor: text('primary_color').notNull().default('#7c3aed'),
  secondaryColor: text('secondary_color').notNull().default('#ffffff'),
  clerkUserId: text('clerk_user_id').notNull().unique(),
  status: merchantStatusEnum('status').notNull().default('trial'),
  trialEndsAt: timestamp('trial_ends_at'),
  suspendedAt: timestamp('suspended_at'),
  suspensionReason: text('suspension_reason'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const programs = pgTable('programs', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  merchantId: text('merchant_id')
    .notNull()
    .references(() => merchants.id, { onDelete: 'cascade' }),
  type: programTypeEnum('type').notNull().default('stamps'),
  pointsPerVisit: integer('points_per_visit').default(10),
  pointsPerEuro: integer('points_per_euro').default(1),
  stampsRequired: integer('stamps_required').default(10),
  expiryDays: integer('expiry_days').default(180),
  welcomeMessage: text('welcome_message').default(
    'Bienvenue dans notre programme de fidélité !'
  ),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const rewards = pgTable('rewards', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  programId: text('program_id')
    .notNull()
    .references(() => programs.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  pointsRequired: integer('points_required').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const customers = pgTable('customers', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  phoneHash: text('phone_hash').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Cashiers défini AVANT transactions (transactions.cashierId le référence)
export const cashiers = pgTable('cashiers', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  merchantId: text('merchant_id')
    .notNull()
    .references(() => merchants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  scannerToken: text('scanner_token')
    .notNull()
    .unique()
    .$defaultFn(() => crypto.randomUUID()),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const cards = pgTable('cards', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  customerId: text('customer_id')
    .notNull()
    .references(() => customers.id, { onDelete: 'cascade' }),
  programId: text('program_id')
    .notNull()
    .references(() => programs.id, { onDelete: 'cascade' }),
  pointsBalance: integer('points_balance').notNull().default(0),
  stampsCount: integer('stamps_count').notNull().default(0),
  qrToken: text('qr_token')
    .notNull()
    .unique()
    .$defaultFn(() => crypto.randomUUID()),
  pushSubscription: text('push_subscription'), // JSON sérialisé
  lastVisitAt: timestamp('last_visit_at'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const transactions = pgTable('transactions', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  cardId: text('card_id')
    .notNull()
    .references(() => cards.id, { onDelete: 'cascade' }),
  cashierId: text('cashier_id').references(() => cashiers.id, {
    onDelete: 'set null',
  }),
  type: transactionTypeEnum('type').notNull(),
  pointsDelta: integer('points_delta').notNull(),
  amountPaid: integer('amount_paid'), // en centimes
  note: text('note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// ─── Types inférés ────────────────────────────────────────────────────────────

export type Merchant = typeof merchants.$inferSelect
export type InsertMerchant = typeof merchants.$inferInsert
export type Program = typeof programs.$inferSelect
export type InsertProgram = typeof programs.$inferInsert
export type Reward = typeof rewards.$inferSelect
export type InsertReward = typeof rewards.$inferInsert
export type Customer = typeof customers.$inferSelect
export type InsertCustomer = typeof customers.$inferInsert
export type Cashier = typeof cashiers.$inferSelect
export type InsertCashier = typeof cashiers.$inferInsert
export type Card = typeof cards.$inferSelect
export type InsertCard = typeof cards.$inferInsert
export type Transaction = typeof transactions.$inferSelect
export type InsertTransaction = typeof transactions.$inferInsert
```

- [ ] **Step 5 : Créer `packages/db/src/index.ts`**

```typescript
import { drizzle } from 'drizzle-orm/neon-http'
import { neon } from '@neondatabase/serverless'
import * as schema from './schema'

const sql = neon(process.env.DATABASE_URL!)
export const db = drizzle({ client: sql, schema })

export * from './schema'
```

- [ ] **Step 6 : Créer `packages/db/.env.example`**

```
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require
```

- [ ] **Step 7 : Installer les dépendances de packages/db**

```bash
cd C:/Users/hugod/loyalty-platform
npm install
```

Expected : `drizzle-orm` et `@neondatabase/serverless` installés dans `packages/db/node_modules` ou hoistés à la racine.

- [ ] **Step 8 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add packages/db/
git commit -m "feat(db): add drizzle schema with all 7 tables"
```

---

## Task 4 : apps/dashboard — Scaffold Next.js 16

**Files:**
- Create: `apps/dashboard/package.json`
- Create: `apps/dashboard/tsconfig.json`
- Create: `apps/dashboard/next.config.ts`
- Create: `apps/dashboard/postcss.config.mjs`
- Create: `apps/dashboard/tailwind.config.ts`
- Create: `apps/dashboard/src/app/globals.css`
- Create: `apps/dashboard/src/app/layout.tsx`
- Create: `apps/dashboard/src/app/page.tsx`
- Create: `apps/dashboard/.env.example`

- [ ] **Step 1 : Créer `apps/dashboard/package.json`**

```json
{
  "name": "dashboard",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3000",
    "build": "next build",
    "start": "next start --port 3000",
    "lint": "next lint"
  },
  "dependencies": {
    "@clerk/nextjs": "^6.0.0",
    "@loyalty/db": "*",
    "clsx": "^2.1.1",
    "geist": "^1.7.0",
    "lucide-react": "^0.577.0",
    "next": "16.1.6",
    "next-themes": "^0.4.6",
    "react": "19.2.3",
    "react-dom": "19.2.3",
    "tailwind-merge": "^3.5.0"
  },
  "devDependencies": {
    "@loyalty/config": "*",
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.1.6",
    "tailwindcss": "^4",
    "tw-animate-css": "^1.4.0",
    "typescript": "^5"
  }
}
```

- [ ] **Step 2 : Créer `apps/dashboard/tsconfig.json`**

```json
{
  "extends": "@loyalty/config/tsconfig",
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3 : Créer `apps/dashboard/next.config.ts`**

```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@loyalty/db'],
}

export default nextConfig
```

- [ ] **Step 4 : Créer `apps/dashboard/postcss.config.mjs`**

```javascript
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}

export default config
```

- [ ] **Step 5 : Créer `apps/dashboard/tailwind.config.ts`**

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}

export default config
```

- [ ] **Step 6 : Créer `apps/dashboard/src/app/globals.css`**

```css
@import 'tailwindcss';
@import 'tw-animate-css';

@custom-variant dark (&:is(.dark *));

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --border: oklch(0.922 0 0);
  --radius: 0.625rem;
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --primary: oklch(0.985 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --border: oklch(1 0 0 / 10%);
}

body {
  background-color: var(--background);
  color: var(--foreground);
  font-family: var(--font-geist-sans), Arial, sans-serif;
}
```

- [ ] **Step 7 : Créer `apps/dashboard/src/app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'

export const metadata: Metadata = {
  title: 'Fidélité Pro — Dashboard',
  description: 'Gérez votre programme de fidélité',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="fr"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body>
        <ClerkProvider>{children}</ClerkProvider>
      </body>
    </html>
  )
}
```

- [ ] **Step 8 : Créer `apps/dashboard/src/app/page.tsx`**

Temporaire — sera remplacé en Plan 3 par le vrai dashboard.

```typescript
import { redirect } from 'next/navigation'

export default function Home() {
  redirect('/dashboard')
}
```

- [ ] **Step 9 : Créer `apps/dashboard/src/app/dashboard/page.tsx`**

```typescript
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const { userId } = await auth()

  if (!userId) {
    redirect('/sign-in')
  }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-muted-foreground mt-2">
        Bienvenue ! Le dashboard complet arrive en Plan 3.
      </p>
    </main>
  )
}
```

- [ ] **Step 10 : Créer `apps/dashboard/src/app/sign-in/[[...sign-in]]/page.tsx`**

```typescript
import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <SignIn />
    </div>
  )
}
```

- [ ] **Step 11 : Créer `apps/dashboard/src/app/sign-up/[[...sign-up]]/page.tsx`**

```typescript
import { SignUp } from '@clerk/nextjs'

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <SignUp />
    </div>
  )
}
```

- [ ] **Step 12 : Créer `apps/dashboard/src/app/suspended/page.tsx`**

Page affichée quand Hugo suspend un marchand.

```typescript
export default function SuspendedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-8">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold text-red-600">
          Compte suspendu
        </h1>
        <p className="mt-4 text-muted-foreground">
          Votre programme de fidélité a été suspendu. Contactez-nous pour
          régulariser votre situation.
        </p>
        <p className="mt-2 font-medium">contact@fidelitepro.com</p>
      </div>
    </div>
  )
}
```

- [ ] **Step 13 : Créer `apps/dashboard/.env.example`**

```
# Clerk — obtenir sur dashboard.clerk.com
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard

# Neon Postgres
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require
```

- [ ] **Step 14 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/
git commit -m "feat(dashboard): scaffold Next.js 16 app with Clerk auth"
```

---

## Task 5 : apps/dashboard — proxy.ts (Clerk middleware Next.js 16)

**Files:**
- Create: `apps/dashboard/src/proxy.ts`

> Note : En Next.js 16, le fichier de middleware s'appelle `proxy.ts` et se place dans `src/` (si on utilise le dossier `src/`).

- [ ] **Step 1 : Créer `apps/dashboard/src/proxy.ts`**

```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/suspended',
])

export default clerkMiddleware(async (auth, req: NextRequest) => {
  // Routes publiques : laisser passer
  if (isPublicRoute(req)) {
    return NextResponse.next()
  }

  // Routes admin : vérifier le rôle
  if (req.nextUrl.pathname.startsWith('/admin')) {
    const { sessionClaims } = await auth()
    if (sessionClaims?.metadata?.role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
  }

  // Toutes les autres routes : protéger
  await auth.protect()
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
```

- [ ] **Step 2 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/dashboard/src/proxy.ts
git commit -m "feat(dashboard): add Clerk middleware (proxy.ts) with admin role check"
```

---

## Task 6 : apps/card — Scaffold Next.js 16 (sans auth)

**Files:**
- Create: `apps/card/package.json`
- Create: `apps/card/tsconfig.json`
- Create: `apps/card/next.config.ts`
- Create: `apps/card/postcss.config.mjs`
- Create: `apps/card/tailwind.config.ts`
- Create: `apps/card/src/app/globals.css`
- Create: `apps/card/src/app/layout.tsx`
- Create: `apps/card/src/app/[slug]/page.tsx`

- [ ] **Step 1 : Créer `apps/card/package.json`**

```json
{
  "name": "card",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3001",
    "build": "next build",
    "start": "next start --port 3001",
    "lint": "next lint"
  },
  "dependencies": {
    "@loyalty/db": "*",
    "clsx": "^2.1.1",
    "geist": "^1.7.0",
    "lucide-react": "^0.577.0",
    "next": "16.1.6",
    "react": "19.2.3",
    "react-dom": "19.2.3",
    "react-qr-code": "^2.0.15",
    "tailwind-merge": "^3.5.0"
  },
  "devDependencies": {
    "@loyalty/config": "*",
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.1.6",
    "tailwindcss": "^4",
    "tw-animate-css": "^1.4.0",
    "typescript": "^5"
  }
}
```

- [ ] **Step 2 : Créer `apps/card/tsconfig.json`**

```json
{
  "extends": "@loyalty/config/tsconfig",
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3 : Créer `apps/card/next.config.ts`**

```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@loyalty/db'],
}

export default nextConfig
```

- [ ] **Step 4 : Créer `apps/card/postcss.config.mjs`** (identique au dashboard)

```javascript
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}

export default config
```

- [ ] **Step 5 : Créer `apps/card/tailwind.config.ts`** (identique au dashboard)

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}

export default config
```

- [ ] **Step 6 : Créer `apps/card/src/app/globals.css`** (identique au dashboard)

```css
@import 'tailwindcss';
@import 'tw-animate-css';

:root {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --radius: 0.625rem;
}

body {
  background-color: var(--background);
  color: var(--foreground);
  font-family: var(--font-geist-sans), Arial, sans-serif;
}
```

- [ ] **Step 7 : Créer `apps/card/src/app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import './globals.css'

export const metadata: Metadata = {
  title: 'Ma carte de fidélité',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 8 : Créer `apps/card/src/app/[slug]/page.tsx`**

Placeholder — sera remplacé en Plan 2 par la vraie carte client.

```typescript
import { notFound } from 'next/navigation'
import { db } from '@loyalty/db'
import { merchants } from '@loyalty/db'
import { eq } from 'drizzle-orm'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function CardPage({ params }: Props) {
  const { slug } = await params
  const merchant = await db
    .select()
    .from(merchants)
    .where(eq(merchants.slug, slug))
    .then((rows) => rows[0])

  if (!merchant) notFound()

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center p-8"
      style={{ backgroundColor: merchant.primaryColor }}
    >
      <h1 className="text-2xl font-bold text-white">{merchant.name}</h1>
      <p className="mt-2 text-white/70">Programme de fidélité</p>
      <p className="mt-8 text-sm text-white/50">
        Inscription en cours de développement…
      </p>
    </main>
  )
}
```

- [ ] **Step 9 : Créer `apps/card/src/app/[slug]/not-found.tsx`**

```typescript
export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-white/60">Programme introuvable.</p>
    </div>
  )
}
```

- [ ] **Step 10 : Créer `apps/card/.env.example`**

```
# Neon Postgres (même URL que dashboard)
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require
```

- [ ] **Step 11 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/card/
git commit -m "feat(card): scaffold Next.js 16 PWA app (no auth)"
```

---

## Task 7 : Install toutes les dépendances + vérifier le build

- [ ] **Step 1 : Installer toutes les dépendances depuis la racine**

```bash
cd C:/Users/hugod/loyalty-platform
npm install
```

Expected : Toutes les dépendances des workspaces installées, pas d'erreur `ERESOLVE`.

Si erreur peer deps :
```bash
npm install --legacy-peer-deps
```

- [ ] **Step 2 : Copier et remplir les .env.local**

```bash
# Dashboard
cp apps/dashboard/.env.example apps/dashboard/.env.local
# Éditer apps/dashboard/.env.local avec les vraies clés Clerk + DATABASE_URL Neon

# Card
cp apps/card/.env.example apps/card/.env.local
# Éditer apps/card/.env.local avec DATABASE_URL Neon

# packages/db
cp packages/db/.env.example packages/db/.env.local
# Éditer packages/db/.env.local avec DATABASE_URL Neon
```

> **Important :** Créer un projet Neon sur https://console.neon.tech et copier la connection string dans les trois `.env.local`.

> **Important :** Créer un projet Clerk sur https://dashboard.clerk.com et copier les clés dans `apps/dashboard/.env.local`.

- [ ] **Step 3 : Générer les migrations Drizzle**

```bash
cd packages/db
npx drizzle-kit generate
```

Expected : Dossier `packages/db/migrations/` créé avec un fichier SQL contenant toutes les tables.

- [ ] **Step 4 : Appliquer les migrations sur Neon**

```bash
cd packages/db
npx drizzle-kit migrate
```

Expected : `All migrations applied` — pas d'erreur.

- [ ] **Step 5 : Vérifier le build du dashboard**

```bash
cd C:/Users/hugod/loyalty-platform
npx turbo build --filter=dashboard
```

Expected : `✓ Compiled successfully` — aucune erreur TypeScript.

Si erreur Clerk ("missing publishable key") : c'est normal si `.env.local` n'est pas rempli. Vérifier les variables Clerk.

- [ ] **Step 6 : Vérifier le build de la card**

```bash
cd C:/Users/hugod/loyalty-platform
npx turbo build --filter=card
```

Expected : `✓ Compiled successfully`.

- [ ] **Step 7 : Lancer les deux apps en dev**

```bash
cd C:/Users/hugod/loyalty-platform
npm run dev
```

Expected :
- Dashboard : http://localhost:3000 → redirige vers `/sign-in` (Clerk)
- Card : http://localhost:3001/test-restaurant → affiche "Programme introuvable" (DB vide)

- [ ] **Step 8 : Commit final**

```bash
cd C:/Users/hugod/loyalty-platform
git add .
git commit -m "chore: verify builds pass and migrations applied"
```

---

## Task 8 : shadcn/ui dans les deux apps

- [ ] **Step 1 : Initialiser shadcn/ui dans dashboard**

```bash
cd apps/dashboard
npx shadcn@latest init -d
```

Répondre aux questions si posées :
- Style : **Default**
- Base color : **Zinc**
- CSS variables : **Yes**

- [ ] **Step 2 : Initialiser shadcn/ui dans card**

```bash
cd ../../apps/card
npx shadcn@latest init -d
```

Mêmes réponses.

- [ ] **Step 3 : Ajouter les composants de base dans dashboard**

```bash
cd apps/dashboard
npx shadcn@latest add button card input label badge separator
```

- [ ] **Step 4 : Ajouter les composants de base dans card**

```bash
cd ../../apps/card
npx shadcn@latest add button card badge
```

- [ ] **Step 5 : Vérifier que le build passe encore**

```bash
cd C:/Users/hugod/loyalty-platform
npx turbo build
```

Expected : Les deux apps buildent sans erreur.

- [ ] **Step 6 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add .
git commit -m "feat: add shadcn/ui to dashboard and card apps"
```

---

## Task 9 : Métadonnées PWA pour apps/card

L'app `card` doit être installable sur l'écran d'accueil pour que les Web Push fonctionnent sur iOS.

**Files:**
- Create: `apps/card/public/manifest.webmanifest`
- Modify: `apps/card/src/app/layout.tsx`

- [ ] **Step 1 : Créer `apps/card/public/manifest.webmanifest`**

```json
{
  "name": "Ma carte de fidélité",
  "short_name": "Fidélité",
  "description": "Votre carte de fidélité digitale",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0a0a0a",
  "theme_color": "#0a0a0a",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

> Note : Les icônes (`icon-192.png`, `icon-512.png`) sont à ajouter dans `apps/card/public/` — pour l'instant, utiliser des placeholders (n'importe quelle image PNG renommée).

- [ ] **Step 2 : Mettre à jour `apps/card/src/app/layout.tsx` pour référencer le manifest**

Remplacer le fichier entier par :

```typescript
import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import './globals.css'

export const metadata: Metadata = {
  title: 'Ma carte de fidélité',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Fidélité',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <head>
        <meta name="theme-color" content="#0a0a0a" />
      </head>
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 3 : Créer des icônes placeholder**

```bash
# Copier n'importe quelle image PNG 192x192 dans apps/card/public/icon-192.png
# Copier n'importe quelle image PNG 512x512 dans apps/card/public/icon-512.png
# Les vraies icônes seront ajoutées lors de la configuration de la marque
```

- [ ] **Step 4 : Commit**

```bash
cd C:/Users/hugod/loyalty-platform
git add apps/card/public/ apps/card/src/app/layout.tsx
git commit -m "feat(card): add PWA manifest for home screen install"
```

---

## ✅ Fin du Plan 1

À ce stade :
- Monorepo Turborepo fonctionnel avec npm workspaces
- `packages/db` : schéma Drizzle complet, migrations appliquées sur Neon
- `packages/config` : tsconfig partagé
- `apps/dashboard` : Next.js 16 + Clerk auth + proxy.ts + pages sign-in/sign-up/suspended
- `apps/card` : Next.js 16 + PWA manifest + page de carte placeholder
- shadcn/ui dans les deux apps
- Les deux apps buildent sans erreur

**Plan 2** implémentera :
- Inscription client (OTP Twilio)
- Affichage de la carte avec QR code
- Interface scanner caissier
- Validation des points (Server Actions)
- Mise à jour temps réel (polling)
