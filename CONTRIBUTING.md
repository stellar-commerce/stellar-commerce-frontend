# Contributing to Stellar Commerce Frontend

Thank you for your interest in contributing! This project is part of the Drips Wave program.

## Getting Started

1. Fork the repository
2. `git clone https://github.com/<your-username>/stellar-commerce-frontend`
3. `npm install`
4. Copy env: `cp .env.example .env.local`
5. `npm run dev`

## Issue Labels

| Label | Points | Examples |
|-------|--------|---------|
| `drips:trivial` | 100 | Fix typos, add tooltips, improve spacing |
| `drips:medium` | 150 | Build new page, add React hook, improve UX |
| `drips:high` | 200 | New feature flow, multi-language support, major component |

## Code Style

- Run `npm run lint` before submitting
- Use TypeScript strictly — no `any`
- All PRs must pass CI (`next build`) before merging

## Commit Messages

Use conventional commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`
