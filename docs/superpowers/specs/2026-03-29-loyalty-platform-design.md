# Loyalty Platform — Design Spec
**Date :** 2026-03-29
**Auteur :** Hugo
**Statut :** Approuvé

---

## Contexte & Objectif

Plateforme SaaS multi-tenant de fidélité digitale à destination des restaurants, vendue en white-label sous la marque de Hugo. Chaque restaurant est un sous-compte (marchand) qui configure son propre programme de fidélité. Les clients finaux accèdent à leur carte via une PWA mobile sans application à télécharger.

**Modèle économique :** abonnement mensuel par marchand, géré manuellement par Hugo (suspension via panneau admin).

**Concurrent de référence :** Loopy Loyalty, Stamp Me, Boomerangme, PassKit.

---

## Architecture

### Structure du repo (Turborepo)

```
loyalty-platform/
├── apps/
│   ├── dashboard/     → app.fidelitepro.com      (marchands + admin Hugo)
│   └── card/          → card.fidelitepro.com      (interface client PWA)
└── packages/
    ├── db/            → schéma Neon Postgres + Drizzle ORM
    ├── ui/            → composants shadcn/ui partagés
    └── config/        → eslint, typescript, tailwind partagés
```

**Déploiement :** 2 projets Vercel distincts (`loyalty-dashboard`, `loyalty-card`) sur le même repo GitHub.

### Domaines

| Domaine | App | Usage |
|---------|-----|-------|
| `app.fidelitepro.com` | dashboard | Dashboard marchand + admin Hugo |
| `card.fidelitepro.com/[slug]` | card | Carte client PWA du restaurant |

---

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Monorepo | Turborepo |
| Framework | Next.js 16 (App Router) |
| Auth | Clerk (marchands + admin) |
| Base de données | Neon Postgres + Drizzle ORM |
| Storage fichiers | Vercel Blob (logos restaurants) |
| UI | shadcn/ui + Tailwind v4 + Geist |
| SMS OTP | Twilio (~0.07€/SMS, inscription client uniquement) |
| Notifications | web-push (npm, Web Push API, gratuit) |
| QR scan | html5-qrcode (caméra web navigateur) |
| QR génération | react-qr-code |
| Cron | Vercel Cron Jobs |
| Déploiement | Vercel |

---

## Base de données (Neon Postgres + Drizzle)

### Schéma

```sql
merchants
  id, slug, name, logo_url
  primary_color, secondary_color
  clerk_org_id
  status: 'trial' | 'active' | 'suspended'
  trial_ends_at, suspended_at, suspension_reason
  created_at

programs
  id, merchant_id
  type: 'points_visit' | 'points_amount' | 'stamps' | 'cashback'
  points_per_visit, points_per_euro, stamps_required
  expiry_days
  welcome_message

rewards
  id, program_id
  name, description, points_required

customers
  id
  phone_hash  -- SHA-256 du numéro, jamais en clair
  created_at

cards
  id, customer_id, program_id
  points_balance, stamps_count
  qr_token    -- UUID unique encodé dans le QR code
  push_subscription  -- JSON (endpoint + clés Web Push)
  last_visit_at, expires_at

transactions
  id, card_id, cashier_id
  type: 'earn' | 'redeem' | 'expire'
  points_delta, amount_paid, note
  created_at

cashiers
  id, merchant_id
  name
  scanner_token  -- token dans l'URL du lien scanner (UUID)
```

**Sécurité :** le numéro de téléphone du client n'est jamais stocké en clair — uniquement son SHA-256.

---

## Flux client

### 1. Inscription
1. Client visite `card.fidelitepro.com/[slug]`
2. Saisit son numéro de téléphone
3. Reçoit un SMS OTP (Twilio)
4. Validé → `customers` + `cards` créés, cookie UUID posé
5. Carte affichée avec QR code

### 2. Carte PWA
- Logo + couleurs du restaurant
- Solde de points + jauge de progression
- QR code (encode `cards.qr_token`)
- Bouton "Ajouter à l'écran d'accueil"
- Historique des 5 dernières visites

### 3. Validation en caisse
1. Caissier ouvre `app.fidelitepro.com/scan/[scanner_token]` (lien partagé par le marchand)
2. Scanne le QR du client (html5-qrcode)
3. Voit le nom/solde du client
4. Clique "Valider visite" ou saisit le montant payé
5. Points crédités via Server Action
6. Carte client mise à jour en temps réel (polling 3s)

### 4. Échange d'une récompense
- Même interface que validation
- Caissier sélectionne "Échanger une récompense"
- `qr_token` régénéré après échange (anti-fraude)
- Transaction `redeem` enregistrée

---

## Dashboard marchand

### Navigation

| Route | Description |
|-------|-------------|
| `/dashboard` | Vue d'ensemble : visites, nouveaux clients, récompenses échangées |
| `/program` | Configuration du programme (type, règles, récompenses) |
| `/appearance` | Logo, couleurs, aperçu temps réel de la carte |
| `/customers` | Liste clients, solde, dernière visite, export CSV |
| `/notifications` | Envoi push notifications avec segmentation |
| `/scanner` | Lien scanner caissier (QR code ou lien à partager) |
| `/settings` | Infos restaurant, adresses |

### Admin Hugo

| Route | Description |
|-------|-------------|
| `/admin/merchants` | Liste tous les marchands + status |
| `/admin/merchants/[id]` | Détail + bouton Suspendre/Réactiver |
| `/admin/stats` | Stats globales plateforme |

---

## Contrôle d'accès & Suspension

**Rôles Clerk :**
- `admin` — Hugo uniquement, accès à `/admin`
- `merchant` — chaque restaurateur, accès uniquement à son sous-compte

**Suspension :** Hugo bascule `merchants.status` à `suspended` depuis `/admin`.

**Effet immédiat via `proxy.ts` :**
- Dashboard → redirect vers `/suspended` (message de contact)
- Card → écran neutre "Programme temporairement indisponible"
- Scanner → bloqué

**Pas de PIN caissier.** Le caissier accède via un `scanner_token` (UUID) dans l'URL du lien, généré par le marchand. Simple et suffisant.

---

## Notifications Web Push

**Inscription :** au chargement de la carte PWA, le navigateur demande l'autorisation. La subscription est stockée dans `cards.push_subscription`.

**Envoi :** Server Action Next.js → librairie `web-push` → gratuit, illimité.

**Segmentation disponible :**
- Tous les clients du programme
- Inactifs depuis X jours
- À N points d'une récompense

**Crons automatiques (Vercel Cron Jobs) :**
- Quotidien 10h : clients inactifs 30j → "Vos points expirent bientôt"
- Quotidien 10h : clients à 1 récompense → "Plus que X points pour [récompense]"

**Limites iOS :** Web Push fonctionne uniquement si la PWA est installée sur l'écran d'accueil (iOS 16.4+). Fonctionnel nativement sur Android Chrome.

---

## Auth (Clerk)

| Utilisateur | Auth | Accès |
|-------------|------|-------|
| Hugo (admin) | Compte Clerk, metadata `role: 'admin'` | `/admin/*` |
| Marchand | Compte Clerk, metadata `role: 'merchant'`, `merchantId` | `/dashboard/*` (son compte uniquement) |
| Client final | Pas de Clerk — UUID en cookie + OTP Twilio | `card.fidelitepro.com/[slug]` |
| Caissier | Pas de Clerk — `scanner_token` dans l'URL | `/scan/[token]` |

---

## Roadmap Phase 2 (post-lancement)

- Apple Wallet (`.pkpass`) via `passkit-generator`
- Google Wallet via API Google Pay & Wallet Console
- Intégration POS : Square, Lightspeed (webhooks)
- Parrainage : lien unique par client, points si quelqu'un s'inscrit
- Multi-établissements : un marchand = plusieurs adresses, points cumulables
- Collecte d'avis Google après visite
- Horaires double points
- Abonnement mensuel avec avantages permanents

---

## Outils open-source intégrés

| Package | Usage |
|---------|-------|
| `react-qr-code` | Génération QR sur la carte client |
| `html5-qrcode` | Scanner QR via caméra web (interface caissier) |
| `web-push` | Envoi notifications Web Push (gratuit) |
| `passkit-generator` | Phase 2 — passes Apple Wallet |
| `drizzle-orm` | ORM TypeScript pour Neon Postgres |

---

## Ce qui n'est PAS dans le scope initial

- Application mobile native (React Native)
- Intégration POS (Phase 2)
- Facturation automatisée (Stripe) — Hugo gère manuellement
- Apple/Google Wallet natif (Phase 2)
- Multi-langue
