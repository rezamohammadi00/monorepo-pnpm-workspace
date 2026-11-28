# How to create a pnpm workspace (NestJS + Next.js + shared package)

Target structure:

```
new-platform/
├── package.json            (private: true)
├── pnpm-workspace.yaml
├── pnpm-lock.yaml          (one lockfile, committed)
├── .gitignore
├── apps/
│   ├── api/                NestJS
│   └── web/                Next.js
└── packages/
    └── shared/             types, schemas, utils (@acme/shared)
```

## Steps

### 1. Create the root

```bash
mkdir new-platform
cd new-platform
pnpm init
mkdir apps
mkdir packages\shared
```

Open the root `package.json` and add `"private": true`.

### 2. Create `pnpm-workspace.yaml`

```yaml
packages:
  - apps/*
  - packages/*
```

### 3. Create the root `.gitignore`, then `git init`

```gitignore
node_modules/
dist/
.next/
out/
*.tsbuildinfo
.env
.env.*
!.env.example
*.log
coverage/
.DS_Store
Thumbs.db
.idea/
.vscode/*
!.vscode/settings.json
```

```bash
git init
```

### 4. Create the apps (inside `apps/`)

```bash
cd apps
pnpm dlx @nestjs/cli new api --skip-git --package-manager pnpm
pnpm create next-app web
cd ..
```

### 5. Create the shared package

`packages/shared/package.json`:

```json
{
  "name": "@acme/shared",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    }
  },
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch"
  },
  "devDependencies": {
    "typescript": "^5.6.0"
  }
}
```

`packages/shared/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "declaration": true,
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

`packages/shared/src/index.ts`:

```ts
export interface User {
  id: number;
  name: string;
  email: string;
}
```

Note: with `NodeNext`, relative imports inside the package need the `.js` extension, e.g. `export * from './user.js';`.

### 6. Clean up inside `apps/*`

Delete these inside `apps/api` and `apps/web` (never at the root):

- `.git` folders
- `.gitignore` files
- `pnpm-lock.yaml` files
- `pnpm-workspace.yaml` files
- `node_modules` folders

Before deleting a nested `pnpm-workspace.yaml`, merge its settings into the root one, for example:

```yaml
packages:
  - apps/*
  - packages/*

ignoredBuiltDependencies:
  - sharp
  - unrs-resolver
```

### 7. Link the shared package into both apps

```bash
pnpm --filter api add @acme/shared@workspace:*
pnpm --filter web add @acme/shared@workspace:*
```

### 8. Add scripts

Root `package.json`:

```json
"scripts": {
  "build": "pnpm -r build",
  "dev": "pnpm --filter @acme/shared build && pnpm -r --parallel dev"
}
```

`apps/api/package.json`:

```json
"dev": "nest start --watch"
```

`apps/web/package.json`:

```json
"dev": "next dev --webpack"
```

Set the API port in `apps/api/src/main.ts` so it doesn't clash with Next:

```ts
await app.listen(4000);
```

### 9. Install and run

```bash
pnpm i
pnpm dev
```

## Reminders

- Every package lists its own dependencies: `pnpm --filter <pkg> add <lib>`.
- Apps read `shared/dist`, not `shared/src`. Keep the watcher running (`pnpm dev`) or rebuild.
- Never commit `node_modules`, `dist`, `.next` or `.env`. Always commit `pnpm-lock.yaml`.
- Use only pnpm. Never run `npm i` or `yarn` inside a package.
- Only one `pnpm-workspace.yaml` and one `.git` should exist, both at the root.

## Quick troubleshooting

| Symptom | Fix |
|---|---|
| `TS18003: No inputs were found` | Check `packages/shared/src/index.ts` exists |
| `node_modules missing` warning | Run `pnpm i` at the root |
| `ENOENT ... build-manifest.json` | Delete `apps/web/.next`, use `next dev --webpack` |
| Next ignores `pnpm-workspace.yaml` | Delete the nested `apps/web/.git` |
| New field not visible in the apps | Rebuild `shared` (or run `pnpm dev`) |
