# Running on Android

Work in this folder. `C:\A` is only for native builds: this path is too long for the C++ build step.

## Day to day

Phone on USB (for Metro) and connected to Tailscale (for the database), `.env.local` present (see `.env.example`). The dev app uses the mini-PC's database, so writes are real data.

```powershell
pnpm dev
```

Starts Metro and keeps USB forwarding for Metro (8081) in place, also after reconnecting the phone. Open Atlas on the phone. The dev build loads its code from Metro, so start `pnpm dev` first: without it Atlas opens on "Host unreachable". (It also forwards 54421, which only the local Docker database needs.)

## After a native change

A new native dependency or an `app.json` change needs a rebuild:

```powershell
robocopy . C:\A /MIR /XD node_modules android ios .git .expo dist /NFL /NDL /NJH /NJS
cd C:\A; pnpm install; pnpm android
```

Then stop that Metro (Ctrl+C) and run `pnpm dev` here.
