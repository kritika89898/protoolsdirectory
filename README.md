# ProToolsDirectory

**Describe a task, get the right tool.** ProToolsDirectory is a searchable directory of 100 verified, browser-based tools and useful websites, with a quick-start guide for every tool, a library of 50 prompt templates, and a community submission flow backed by an admin review queue.

**[Live site](https://protoolsdirectory.kritika-protools-2026.workers.dev/)**

## Demo

[![ProToolsDirectory demo video](https://img.youtube.com/vi/<YOUTUBE_VIDEO_ID>/maxresdefault.jpg)]((https://youtu.be/AFR-ekVCo_w))

*Click to watch the walkthrough.*

## Features

- **Task-based search.** Type what you want to do ("plan a trip", "create an image") and get ranked matches from a catalog of 100 resources. Matches are scored across names, primary tasks, summaries, categories, search phrases and feature notes, with name matches weighted highest.
- **12 categories.** Business and Marketing, Design and Creative, Developer Resources, DIY and Reference, Education and Study, Games and Interactive, Health and Fitness, Image and Photo, Productivity and Utilities, Research and Writing, Travel and Maps, Video and Audio.
- **Tool profiles.** Each tool has its own page with its type (AI, Interactive, Developer, Reference or Website), pricing, whether login or installation is required, features, and a verification badge (`verified` or `partially_verified`).
- **100 quick-start guides.** One guide per tool, built from confirmed catalog facts. Details that are not confirmed are marked as such instead of guessed.
- **50 prompt templates.** Searchable and filterable by category, built on a context, task, constraints, output pattern.
- **Community submissions.** Anyone can suggest a tool. Submissions enter a `pending` queue, and nothing is published until an admin approves it.
- **Admin review queue.** Allowlisted administrators can edit, approve or reject submissions. Approval creates the catalog entry and records who reviewed it and when.

## Architecture

```text
Browser (static HTML, CSS and vanilla JS, no framework)
        │  GET /api/resources   POST /api/submissions
        ▼
Single fetch-handler server ──► SQLite-compatible database (binding `DB`)
   ├─ serves the static pages and data files
   ├─ public JSON API
   └─ admin API and /admin page, behind an authenticated-user allowlist
```

The frontend is dependency-free. On `localhost` it reads the bundled `resources.json` instead of calling the API, so the UI can be previewed with any static file server. Submissions and the admin queue need the database.

## Data model

| Table | Purpose |
| --- | --- |
| `resources` | Slug, name, official URL, canonical domain, type, AI flag, primary task, summary, pricing, login and install requirements, verification status, published flag |
| `tasks` | Search phrases per resource, ordered |
| `features` | Feature notes per resource, ordered |
| `categories` and `resource_categories` | 12 categories, linked many-to-many to resources |
| `submissions` | Name, URL, submitter details, relationship, task, notes, `status` (`pending`, `approved`, `rejected`), `reviewed_at`, `reviewed_by_email` |

Migrations live in `.openai/drizzle/`:

1. `0000_catalog_and_submissions.sql` creates the schema and seeds the 100 resources, 12 categories, tasks, features and category links.
2. `0001_submission_review_audit.sql` adds the `reviewed_by_email` audit column.

## API

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/resources` | Public | Published catalog with tasks, features and categories (cached for 60 seconds) |
| `POST` | `/api/submissions` | Public | Create a submission in `pending` status |
| `GET` | `/api/admin/submissions?status=` | Admin | List submissions by `pending`, `approved`, `rejected` or `all` (latest 100) |
| `PATCH` | `/api/admin/submissions/:id` | Admin | `update`, `approve` or `reject` a submission |
| `GET` | `/admin` | Admin | Review queue page |

## Submission and review workflow

1. A visitor submits a tool name, official URL, primary task, their name and email, and their relationship to the tool.
2. The server validates the input: required fields, length limits, email format, and an `http` or `https` URL. A hidden honeypot field silently drops bot submissions. A URL that is already pending returns `409`.
3. An admin reviews the entry and can correct its name, URL, task or notes first.
4. **Approve** inserts the resource, its search phrase and its category in one atomic batch. It generates a unique slug, defaults the verification status to `partially_verified`, rejects URLs already in the directory, and stores the reviewer's email and timestamp. **Reject** records the same audit details.

## Admin access

Admin routes read the authenticated-user headers supplied by the hosting platform and check them against an allowlist. An unauthenticated request to `/admin` is redirected to sign-in, an authenticated user who is not on the allowlist gets `403`, and admin API calls return `401`.

| Variable | Purpose |
| --- | --- |
| `ADMIN_EMAILS` | Comma-separated administrator emails |
| `ADMIN_USER_IDS` | Comma-separated administrator user IDs |

## Tech stack

Vanilla JavaScript, HTML and CSS · a single fetch-handler server · SQLite-compatible database accessed through a `DB` binding · SQL migrations managed with Drizzle.

## Deployment notes

- Bind a database as `DB` and apply the migrations in `.openai/drizzle/` in order.
- Set `ADMIN_EMAILS` or `ADMIN_USER_IDS` to enable the admin queue.
- The server serves the static pages, `resources.json`, `prompts.json` and the social preview image itself, with `nosniff` and a strict referrer policy on responses.

- Keep uncertain information clearly marked for review

## Status

The public directory and D1-backed resource API are live. Administrator authentication must be configured separately before using the private review dashboard on a self-hosted deployment.
