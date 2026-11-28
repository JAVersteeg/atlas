# Running on Android

Work in this folder. `C:\A` is only for native builds: this path is too long for the C++ build step.

## Day to day

Phone on USB, `.env.local` present (`EXPO_PUBLIC_SUPABASE_URL=http://localhost:54421`, anon key from `pnpm db:status`).

```powershell
pnpm dev
```

Starts Metro and keeps USB forwarding for Metro (8081) and Supabase (54421) in place, also after reconnecting the phone. Open Atlas on the phone.

## After a native change

A new native dependency or an `app.json` change needs a rebuild:

```powershell
robocopy . C:\A /MIR /XD node_modules android ios .git .expo dist /NFL /NDL /NJH /NJS
cd C:\A; pnpm install; pnpm android
```

Then stop that Metro (Ctrl+C) and run `pnpm dev` here.
