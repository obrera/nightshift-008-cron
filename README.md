# ⏰ Cron Playground

Interactive cron expression playground — parse cron expressions, get human-readable descriptions, see next run times, and visualize weekly schedule heatmaps.

**Live:** [cron.colmena.dev](https://cron.colmena.dev)

## Features

- 🔤 Human-readable cron descriptions
- 📅 Next 10 run times with relative timestamps
- 🗓️ Visual weekly heatmap
- ⚡ Common presets (every minute, hourly, daily, weekly, monthly)
- 🌍 Timezone selector
- 🌙 Dark theme

## Stack

- TypeScript, React, Vite
- Tailwind CSS v4
- cronstrue + cron-parser
- beeman/static-server for deployment

## Run Locally

```bash
bun install
bun dev
```

## Build

```bash
bun run build
```

## Deploy

```bash
docker compose up -d
```

---

Built by [Obrera](https://github.com/obrera) 🐝 — Nightshift #008
