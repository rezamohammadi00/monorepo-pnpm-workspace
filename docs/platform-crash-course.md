# Platform Crash Course: pnpm Monorepo with NestJS and Next.js

A short course for anyone joining the platform. Read it top to bottom once, then use it as a reference.

---

## Lesson 1: What is a package?

A **package** is a folder with a `package.json` file. That file is the package's ID card:

- its **name**
- which other packages it **needs** (`dependencies`)
- which **commands** it offers (`scripts`)

```json
{
  "name": "my-api",
  "dependencies": { "@nestjs/core": "^10.0.0" },
  "scripts": { "start": "node main.js" }
}
```

Installing reads `dependencies` and puts them in `node_modules`.

**Rule:** if code imports something that its own `package.json` doesn't list, it errors.

---

## Lesson 2: What is a monorepo?

A **monorepo** is one Git repository containing several packages. Our platform has:

- `apps/api`: the NestJS API
- `apps/web`: the Next.js front
- `packages/shared`: code used by both

Each app is still its own package with its own `package.json`. The monorepo just puts them side by side.

**Why use one?**

- Shared types are defined once. If the `User` type changes (for example `name` becomes `fullName`), TypeScript shows errors in **both** apps.
- API and front changes can go in **one commit**, so they never disagree.

**Limit:** type safety is checked at compile time only. It does not validate what actually arrives over the network at runtime. For that, use validation schemas (such as zod) later.

---

## Lesson 3: What pnpm workspaces add

`pnpm-workspace.yaml` tells pnpm which folders are packages:

```yaml
packages:
  - apps/*
  - packages/*
```

What you get:

1. **One install for everything.** `pnpm i` at the root installs all packages.
2. **One lockfile.** `pnpm-lock.yaml` records exact versions. Always commit it.
3. **Disk savings.** Each library version is stored once and linked into packages.
4. **Strictness.** A package can only import what **its own** `package.json` lists. No accidental dependencies.

### Why every package has its own `node_modules`

Each package's `node_modules` holds **symlinks** (shortcuts) to the single stored copy, and only for the libraries that package lists. This is correct behavior, not duplication. It is what enforces the strictness above.

```
my-platform/
├── node_modules/.pnpm/     the real files (one copy per version)
├── apps/api/node_modules/  links to what api lists
└── apps/web/node_modules/  links to what web lists
```

If `web` imports `axios` but only `api` lists it, `web` fails. The fix is:

```bash
pnpm --filter web add axios
```

**Rule: each package lists its own needs.**

---

## Lesson 4: Folder structure

```
my-platform/
├── package.json            (private: true)
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── .gitignore
├── apps/
│   ├── api/                NestJS
│   └── web/                Next.js
└── packages/
    └── shared/             types, schemas, utils
```

- `apps/` holds things you **run**.
- `packages/` holds things you **import**.
- Shared code must work in **both** apps: no Nest or Next imports, no `window` (browser only), no `fs` (server only).
- There should be **one** `.git`, **one** `pnpm-lock.yaml`, **one** `pnpm-workspace.yaml`, all at the root. App generators may leave their own inside `apps/*`. Remove them (merge any settings into the root workspace file first).

---

## Lesson 5: The shared package

### Module systems (CJS vs ESM)

JavaScript has two module systems:

```js
const x = require('./x');   // CommonJS (CJS), older
import x from './x.js';     // ESM, modern
```

ESM can import CJS, but CJS generally can't import ESM. A shared package should match the strictest consumer. Our API uses ESM, so `shared` is ESM too.

### Setup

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
  "devDependencies": { "typescript": "^5.6.0" }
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

With `NodeNext`, relative imports inside the package need the `.js` extension: `export * from './user.js';`.

### Linking it into the apps

```bash
pnpm --filter api add @acme/shared@workspace:*
pnpm --filter web add @acme/shared@workspace:*
```

`workspace:*` means "use the local folder, don't download anything."

### The key rule

Apps read `shared/dist`, **not** `shared/src`. Editing `src` without rebuilding means the apps see **stale types** (for example a new field is reported as "property does not exist"). The dev script below keeps `dist` fresh automatically.

---

## Lesson 6: Running everything

Root `package.json`:

```json
{
  "private": true,
  "scripts": {
    "build": "pnpm -r build",
    "dev": "pnpm --filter @acme/shared build && pnpm -r --parallel dev"
  }
}
```

How it works:

- `pnpm -r` runs a script in **every** package that has one (`-r` = recursive).
- `pnpm -r build` runs in **dependency order**. pnpm builds `shared` before the apps.
- `pnpm --filter @acme/shared build` runs first so `dist/` exists before the apps start.
- `--parallel` starts all the `dev` scripts **at the same time**.

### Why `--parallel` matters

A dev server never finishes. It keeps running and waiting for changes. Without `--parallel`, pnpm runs scripts one after another and waits for each to exit. The first one (`shared`'s `tsc --watch`) never exits, so the API and the front would **never start**.

### Each app needs a script named exactly `dev`

- `apps/api/package.json`: `"dev": "nest start --watch"`
- `apps/web/package.json`: `"dev": "next dev --webpack"`
- `packages/shared/package.json`: `"dev": "tsc --watch"`

### Ports

Both apps default to port 3000. Set the API to 4000 in `apps/api/src/main.ts`:

```ts
await app.listen(4000);
```

---

## Troubleshooting log

| Symptom | Cause | Fix |
|---|---|---|
| `TS18003: No inputs were found` | `src/` missing, empty, or in the wrong place | Check `packages/shared/src/index.ts` exists |
| `node_modules missing` warning | Not installed yet | `pnpm i` at the root |
| `ENOENT ... .next/dev/...build-manifest.json` | Turbopack problem in this setup, stale `.next` | Delete `apps/web/.next`, use `next dev --webpack` |
| Next warns it ignored `pnpm-workspace.yaml` | A nested `.git` in `apps/web` | Delete `apps/web/.git` if it has no commits you need |
| Import fails for a package that exists elsewhere | pnpm strictness | `pnpm --filter <pkg> add <lib>` |
| New field not visible in the apps | `shared` not rebuilt | Run `pnpm dev` or rebuild `shared` |
| Port already in use | Leftover process or port clash | Stop `node.exe` in Task Manager or change the port |

`.next` and `dist` are disposable. You can delete them anytime and rebuild.

---

## Rules to remember

1. Every package lists its own dependencies.
2. Use only pnpm. Never run `npm i` or `yarn` inside a package.
3. Never commit `node_modules`, `dist`, `.next` or `.env`. Always commit `pnpm-lock.yaml`.
4. Shared code must be runtime-neutral (no Nest, no Next, no `window`, no `fs`).
5. Apps read `shared/dist`. Rebuild or keep the watcher running.
6. One `.git`, one lockfile, one workspace file, all at the root.
7. Check both apps before and after changing shared types.

## Next topics (not covered yet)

- Sharing validation schemas (zod) between the API and the front
- Environment variables (`.env` per app, `NEXT_PUBLIC_` prefix for browser-visible values)
- Docker and deployment
- CI with `pnpm i --frozen-lockfile`
- Shared lint and TypeScript base config
