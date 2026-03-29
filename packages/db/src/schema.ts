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

// Défini AVANT transactions (transactions.cashierId le référence)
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
  pushSubscription: text('push_subscription'),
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
  amountPaid: integer('amount_paid'),
  note: text('note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const otpCodes = pgTable('otp_codes', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  phoneHash: text('phone_hash').notNull(),
  code: text('code').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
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
export type OtpCode = typeof otpCodes.$inferSelect
export type InsertOtpCode = typeof otpCodes.$inferInsert
