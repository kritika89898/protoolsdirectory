# ProToolsDirectory

Discover useful AI tools and websites by describing the task you want to complete.

**Live website:** [protoolsdirectory.kritika-protools-2026.workers.dev](https://protoolsdirectory.kritika-protools-2026.workers.dev/)

## About the project

ProToolsDirectory is a task-first directory for useful websites, including AI products, browser utilities, interactive experiences, reference sites, and developer resources. Instead of requiring visitors to know a product name, the directory helps them search for an outcome such as “remove an image background,” “build a virtual planet,” or “create a presentation.”

## Current content

- 100 useful tools and websites
- 100 practical guides
- 50 original professional prompt templates
- 347 natural-language task phrases
- 198 resource features

## Features

- Search tools and websites by task
- Browse controlled categories
- View detailed resource profiles, features, requirements, and verification status
- Read practical usage guides
- Search and copy professional prompt templates
- Submit a new resource for review
- Store catalog data and submissions in Cloudflare D1
- Review pending submissions through the included administrator workflow

## Technology

- React and TypeScript
- vinext and Vite
- Cloudflare Workers
- Cloudflare D1 with Drizzle ORM

## Run locally

Node.js `22.13.0` or newer is required.

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build:cloudflare
```

## Cloudflare deployment

The Worker and D1 binding are configured in `wrangler.jsonc`.

For the first deployment, authenticate with Cloudflare, apply the database migrations, and deploy:

```bash
npx wrangler login
npm run db:migrate:cloudflare
npm run build:cloudflare
npx wrangler deploy
```

Cloudflare can also deploy automatically from the connected GitHub repository. Use:

- Build command: `npm run build:cloudflare`
- Deploy command: `npx wrangler deploy`
- Production branch: `main`

See [CLOUDFLARE_DEPLOYMENT.md](./CLOUDFLARE_DEPLOYMENT.md) for database, administrator authentication, validation, and custom-domain guidance.

## Useful commands

```bash
npm run dev                    # Start local development
npm run build:cloudflare       # Build the standalone Worker
npm run db:migrate:cloudflare  # Apply D1 migrations
npm test                       # Build and run automated tests
npm run lint                   # Run code-quality checks
```

## Data principles

- Store original summaries instead of republishing source transcripts
- Preserve claims such as “no login required” only when stated or independently verified
- Never infer that a website is free merely because it does not require login
- Deduplicate resources by their canonical website identity
- Keep uncertain information clearly marked for review

## Status

The public directory and D1-backed resource API are live. Administrator authentication must be configured separately before using the private review dashboard on a self-hosted deployment.
