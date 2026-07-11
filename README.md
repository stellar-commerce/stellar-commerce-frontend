# Stellar Commerce — Frontend

> The merchant-facing Next.js 15 application for [Stellar Commerce](https://github.com/stellar-commerce) — an open-source payment gateway that lets anyone accept USDC on the Stellar network without a middleman.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Pages & Routes](#pages--routes)
- [Auth Flow](#auth-flow)
- [Wallet Integration](#wallet-integration)
- [Payment Checkout Flow](#payment-checkout-flow)
- [State Management](#state-management)
- [Environment Variables](#environment-variables)
- [Quick Start](#quick-start)
- [Key Components](#key-components)
- [API Integration](#api-integration)
- [Roadmap](#roadmap)
- [License](#license)

---

## Overview

Stellar Commerce Frontend is a Next.js 15 merchant dashboard that handles the complete payment lifecycle on Stellar:

- **Merchants** connect a Stellar wallet (Freighter or LOBSTR), sign a challenge message to authenticate (no transaction, no fees), and land on a dashboard where they create payment links.
- **Customers** visit a public checkout page (`/pay/:id`), scan a QR code or click a button to pay with any Stellar wallet, and see a real-time confirmation screen.

The frontend talks exclusively to the [Stellar Commerce Backend](../stellar-commerce-backend) REST API and never touches the blockchain directly — verification is handled server-side via the Soroban `payment_registry` contract.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser / Client                         │
│                                                                 │
│  ┌──────────────┐   ┌──────────────────┐   ┌───────────────┐   │
│  │  Wallet Kit  │   │  TanStack Query  │   │  React State  │   │
│  │  (Freighter/ │   │  (server state,  │   │  (wallet,     │   │
│  │   LOBSTR)    │   │   mutations)     │   │   auth)       │   │
│  └──────┬───────┘   └────────┬─────────┘   └───────┬───────┘   │
│         │                    │                      │           │
│  ┌──────▼──────────────────────────────────────────▼───────┐   │
│  │                    Next.js App Router                    │   │
│  │                                                          │   │
│  │  /              /login      /dashboard    /pay/:id       │   │
│  │  Landing        Auth page   Dashboard     Checkout       │   │
│  └──────────────────────────┬───────────────────────────────┘   │
│                             │                                   │
│                    ┌────────▼────────┐                          │
│                    │   services/api  │  (axios + JWT cookie)    │
│                    └────────┬────────┘                          │
└─────────────────────────────┼───────────────────────────────────┘
                              │ HTTP/REST
                    ┌─────────▼─────────┐
                    │  Backend API      │
                    │  :8080            │
                    └───────────────────┘
```

### Request flow for a merchant login

```
Browser                         Backend (Axum)
  │                                   │
  ├─ GET /auth/challenge?address=G... ►│ generates nonce, stores in DB
  │◄─ { nonce, message, expires_at } ─┤
  │                                   │
  ├─ wallet.signMessage(message) ──── wallet signs (no on-chain tx)
  │                                   │
  ├─ POST /auth/verify ───────────── ►│ verify Ed25519 sig
  │◄─ { token } ──────────────────── ─┤ issues JWT (24h)
  │                                   │
  ├─ Cookie.set("sc_token", token)    │
  │                                   │
  ├─ GET /merchants/me ─────────────► │ fetch profile
  │◄─ { id, wallet_address, ... } ─── ┤
```

### Request flow for a customer payment

```
Customer Browser                Backend (Axum)          Stellar Network
     │                               │                        │
     ├─ GET /payment-links/:id ─────►│                        │
     │◄─ { amount, merchant, ... } ──┤                        │
     │                               │                        │
     ├─ QR scan / Connect Wallet     │                        │
     │                               │                        │
     ├─ wallet.signAndSubmitTx ──────────────────────────────►│
     │◄─ { hash } ─────────────────────────────────────────── ┤
     │                               │                        │
     ├─ POST /payments/:id/verify ──►│                        │
     │  { tx_hash }                  ├─ Soroban RPC: is_paid─►│
     │                               │◄─ bool ─────────────── ┤
     │◄─ { paid: true } ─────────────┤                        │
```

---

## Tech Stack

| Concern | Library | Version |
|---|---|---|
| Framework | Next.js (App Router) | 15.1.0 |
| Language | TypeScript | 5.7.3 |
| Styling | Tailwind CSS | 3.4.17 |
| Wallets | Stellar Wallets Kit | 1.3.0 |
| Stellar SDK | @stellar/stellar-sdk | 12.3.0 |
| Server state | TanStack Query | 5.66.0 |
| Forms | React Hook Form + Zod | 7.54.2 / 3.24.1 |
| HTTP client | axios | 1.7.9 |
| QR codes | qrcode.react | 4.2.0 |
| Toasts | sonner | 1.7.4 |
| Cookies | js-cookie | 3.0.5 |
| Icons | lucide-react | 0.469.0 |

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx          # Wallet sign-in page
│   ├── (dashboard)/
│   │   └── dashboard/
│   │       ├── layout.tsx          # Dashboard layout with Navbar
│   │       └── page.tsx            # Main merchant dashboard
│   ├── api/
│   │   └── auth/route.ts           # Next.js route handler: POST /api/auth/logout
│   ├── pay/
│   │   └── [id]/page.tsx           # Public checkout page
│   ├── globals.css
│   ├── layout.tsx                  # Root layout (Providers + Toaster)
│   └── page.tsx                    # Landing page
│
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx              # Top nav with wallet address + logout
│   │   ├── Providers.tsx           # QueryClient + WalletProvider wrapper
│   │   └── ProtectedRoute.tsx      # Auth guard, redirects unauthenticated users
│   ├── payment/
│   │   ├── PaymentLinkForm.tsx     # Create payment link form (React Hook Form + Zod)
│   │   └── PaymentLinkList.tsx     # List + copy payment links
│   └── wallet/
│       ├── WalletConnectButton.tsx # Connect / disconnect button
│       └── WalletProvider.tsx      # Stellar Wallets Kit context
│
├── hooks/
│   ├── useAuth.ts                  # Challenge/sign/verify auth flow + session restore
│   └── usePaymentLinks.ts          # TanStack Query: list + create payment links
│
└── services/
    └── api.ts                      # Typed axios client for all backend endpoints
```

---

## Pages & Routes

| Route | Access | Description |
|---|---|---|
| `/` | Public | Landing page with wallet connect CTA and feature overview |
| `/login` | Public | Wallet-based sign-in; redirects to dashboard on success |
| `/dashboard` | Protected | Create and manage payment links |
| `/dashboard/settings` | Protected | Merchant profile (display name, email) |
| `/pay/:id` | Public | Customer-facing checkout page with QR code |

---

## Auth Flow

Authentication uses a **wallet challenge/response** pattern — no password, no email, no fees.

```typescript
// hooks/useAuth.ts

const login = async () => {
  // 1. Request a one-time nonce from the backend
  const { nonce, message } = await getChallenge(address);

  // 2. Ask the wallet to sign the message bytes
  //    Freighter/LOBSTR signs with the wallet's Ed25519 private key.
  //    The user sees a prompt — no transaction is submitted.
  const signature = await signMessage(message);

  // 3. POST the signature to the backend for verification
  const { token } = await verifySignature(address, nonce, signature);

  // 4. Persist the JWT in a cookie (1-day expiry, SameSite=Strict)
  Cookies.set("sc_token", token, { expires: 1, sameSite: "strict" });

  // 5. Fetch and cache the merchant profile
  const merchant = await getMe();
};
```

On every app load, `useAuth` checks for an existing `sc_token` cookie and calls `GET /merchants/me` to restore the session silently. If the token is expired the cookie is cleared and the user is redirected.

---

## Wallet Integration

Wallet support is provided by [`@creit-tech/stellar-wallets-kit`](https://github.com/Creit-Tech/Stellar-Wallets-Kit), which gives a unified interface over Freighter, LOBSTR, and other Stellar wallets.

```typescript
// components/wallet/WalletProvider.tsx

const walletKit = new StellarWalletsKit({
  network: WalletNetwork.TESTNET, // or PUBLIC for mainnet
  selectedWalletId: WalletType.FREIGHTER,
  modules: [new FreighterModule(), new LobstrModule()],
});

// Open wallet selection modal
await kit.openModal({
  onWalletSelected: async (option) => {
    kit.setWallet(option.id);
    const { address } = await kit.getAddress();
    // persist to localStorage for session continuity
    localStorage.setItem("sc_address", address);
  },
});

// Sign a message (used in auth flow)
const { signedMessage } = await kit.signMessage({ message, address });
```

The `WalletProvider` wraps the entire app and exposes a `useWallet()` hook:

```typescript
const {
  kit,           // StellarWalletsKit instance
  address,       // connected G... address or null
  isConnected,   // boolean
  isConnecting,  // boolean
  connect,       // () => Promise<void>  — opens wallet modal
  disconnect,    // () => void           — clears address + tokens
  signMessage,   // (msg: string) => Promise<string>
} = useWallet();
```

---

## Payment Checkout Flow

The `/pay/:id` page is fully public — customers don't need an account.

```typescript
// app/pay/[id]/page.tsx

// 1. Build a SEP-0007 payment URI for QR encoding
const buildStellarUri = (link: PaymentLink): string => {
  const asset = "USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
  const memo = link.memo
    ? `&memo=${encodeURIComponent(link.memo)}&memo_type=text`
    : "";
  return `web+stellar:pay?destination=${link.merchant_id}`
    + `&amount=${link.amount_usdc.toFixed(7)}`
    + `&asset_code=${asset}${memo}`;
};

// 2. The QR code encodes the SEP-0007 URI — any Stellar wallet can scan it
<QRCodeSVG value={stellarUri} size={180} level="M" includeMargin />

// 3. After payment, notify the backend to verify on-chain
const status = await verifyPayment(id, txHash);
if (status.paid) setPaid(true);
```

The page also polls `GET /payments/:id/status` every 5 seconds so customers who pay by scanning the QR on a separate device get the confirmation screen automatically.

---

## State Management

Server state (API data) is managed by **TanStack Query**. All queries and mutations go through the typed functions in `services/api.ts`.

```typescript
// hooks/usePaymentLinks.ts

export function usePaymentLinks() {
  const queryClient = useQueryClient();

  // Fetch all payment links for the authenticated merchant
  const { data: links = [], isLoading } = useQuery({
    queryKey: ["payment-links"],
    queryFn: listMyPaymentLinks,
  });

  // Create a new payment link and invalidate the list cache
  const createMutation = useMutation({
    mutationFn: createPaymentLink,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment-links"] });
      toast.success("Payment link created!");
    },
  });

  return { links, isLoading, create: createMutation.mutate, isCreating: createMutation.isPending };
}
```

The `QueryClient` is configured with a 1-minute stale time and 1 retry, initialized once in `Providers.tsx` to avoid resetting on re-renders.

---

## Environment Variables

Create `.env.local` from the example:

```bash
cp .env.example .env.local
```

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | URL of the Stellar Commerce Backend |
| `NEXT_PUBLIC_STELLAR_NETWORK` | `testnet` | `testnet` or `mainnet` — controls wallet network |

Both variables are prefixed `NEXT_PUBLIC_` so they are available in client-side code. Never put secrets here.

---

## Quick Start

**Prerequisites:** Node.js 20+

```bash
# 1. Install dependencies
npm install

# 2. Copy environment config
cp .env.example .env.local

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The backend must be running on port 8080 for auth and API calls to work. See [stellar-commerce-backend](../stellar-commerce-backend/README.md) for setup instructions.

```bash
# Type-check without building
npm run type-check

# Lint
npm run lint

# Production build
npm run build && npm start
```

### Seeding GitHub Issues (Drips)

The `scripts/` directory contains a seed script for creating GitHub issues across all three repos:

```bash
# Dry run — preview all issues without creating them
DRY_RUN=true node scripts/seed-issues.js

# Create issues in all repos
GITHUB_TOKEN=ghp_... GITHUB_ORG=stellar-commerce node scripts/seed-issues.js

# Seed only the frontend repo
GITHUB_TOKEN=ghp_... GITHUB_ORG=stellar-commerce REPO=frontend node scripts/seed-issues.js
```

---

## Key Components

### `WalletConnectButton`

Renders a "Connect Wallet" button that opens the Stellar Wallets Kit modal, or a connected state showing the truncated address with a disconnect option.

```tsx
<WalletConnectButton />
// → "Connect Wallet" (disconnected)
// → "GCEZWK…3GJ0  [Disconnect]" (connected)
```

### `PaymentLinkForm`

A validated form (React Hook Form + Zod) that accepts a USDC amount, optional memo, and optional description. Converts the human-readable USDC amount to stroops before submitting.

```tsx
// 1 USDC = 10,000,000 stroops
const amount_stroops = Math.round(amount_usdc * 10_000_000);
```

### `PaymentLinkList`

Renders a card for each payment link with amount, memo, creation date, a "View" link to the checkout page, and a "Copy Link" button that copies the checkout URL to clipboard.

### `ProtectedRoute`

Wraps any page that requires authentication. If the wallet is not connected it redirects to `/`. If the wallet is connected but the JWT is absent it shows an inline "Sign in" prompt.

---

## API Integration

All backend calls go through `services/api.ts`, which sets up a typed axios instance that automatically attaches the JWT cookie as a Bearer token:

```typescript
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080",
});

api.interceptors.request.use((config) => {
  const token = Cookies.get("sc_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

Exported functions mirror the backend API surface:

```typescript
// Auth
getChallenge(address: string): Promise<ChallengeResponse>
verifySignature(address, nonce, signature): Promise<VerifyResponse>

// Merchant
getMe(): Promise<Merchant>
updateMe({ display_name?, email? }): Promise<Merchant>

// Payment Links
createPaymentLink(payload): Promise<PaymentLink>
getPaymentLink(id): Promise<PaymentLink>
listMyPaymentLinks(): Promise<PaymentLink[]>

// Payments
getPaymentStatus(id): Promise<PaymentStatus>
verifyPayment(id, tx_hash): Promise<PaymentStatus>
```

---

## Roadmap

| Version | Focus |
|---|---|
| **v0.1** (current) | Core flow: wallet auth, dashboard, payment links, QR checkout |
| v0.2 | Invoices, email notifications, payment history table |
| v0.3 | Revenue analytics charts, CSV export |
| v0.4 | Dark mode, mobile polish, merchant branding on checkout page |
| v0.5 | Subscription plan builder and subscriber management UI |

See [ROADMAP.md](./ROADMAP.md) for the full task breakdown.

---

## License

MIT — see [LICENSE](./LICENSE).
