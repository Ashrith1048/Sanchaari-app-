# Sanchaari v12

Mobile-first travel social web app for India: posts, stories, group trips, trip rooms with SOS and family link.

- Traveller app: `/app` (guest preview works without an account)
- Host portal: `/host`
- Admin panel: `/admin`

Stack: Vite + React + TypeScript + Tailwind, Supabase (auth, Postgres with row level security, storage, realtime), Vercel.
Database objects are prefixed `sn_` in the `sanchaari-app` Supabase project. Payments run in test mode until Razorpay is connected.

```
npm install
npm run dev
```
