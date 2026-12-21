# P2P Debt — Frontend

Aurora Glass design system · Vite + React 19 + Tailwind CSS v4 + Framer Motion.

## Stack

| Layer | Choice |
|-------|--------|
| Build | Vite 7 |
| UI | React 19 |
| Styling | Tailwind CSS v4 (CSS-first `@theme` tokens) |
| Motion | Framer Motion 12 |
| Font | Sora (400 / 500 / 600) |

## Structure

```
src/
├── components/
│   ├── auth/        # AuthLayout, AuroraWave, SocialRow
│   └── ui/          # Button, Input (design-system primitives)
├── screens/auth/    # Login (Step 1), OTP flow (Step 2)…
├── services/        # authService (mock → real API swap point)
└── lib/             # constants: breakpoints + motion values
```

## Commands

```bash
npm install
npm run dev      # local dev on :3000
npm run build    # production build → dist/
```

## Environment

| Variable | Purpose | Default |
|----------|---------|---------|
| `VITE_API_BASE_URL` | Backend API base (set in Vercel when real API is wired) | `http://localhost:5000/api` |

## Deployment

Vercel project `p2p-debt-frontend` — Git-connected: every push to `main`
auto-deploys Production. Framework pinned in `vercel.json` (`vite`,
output `dist/`).

> Monorepo note: this project's Vercel **Root Directory** must stay set to
> `web` so Git builds compile the frontend, not the repo root (backend).
