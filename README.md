# ethoughtner

A quiet digital gallery for random thoughts you want to leave behind without anyone knowing it was you. No accounts, no tracking, nothing recorded.

Read through a shuffled deck of thoughts, save favorites to your device, export clean shareable images, or write your own anonymously.

## Run locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Hosting on Cloudflare Pages + D1

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Database:** Create a Cloudflare D1 database, bind it to your Pages project as `DB`, and run `migrations/0001_init.sql`.
