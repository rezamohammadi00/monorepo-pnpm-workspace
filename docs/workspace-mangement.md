```pnpm install``` :From the root you run pnpm install once. pnpm finds all the packages, reads all their package.json files, and installs everything. It also creates a single pnpm-lock.yaml that records exact versions for the whole repo.

---

```pnpm --filter web add axios``` : ```--filter web means``` run this command only for the package named web(or api or other apps).

---

```pnpm-workspace.yaml```: This says "every folder inside apps/ and packages/ that has a package.json is part of this workspace."
```
packages:
  - apps/*
  - packages/*
```

---

how can i recreate this workspace again?
```
mkdir monorepo-pnpm-workspace
cd monorepo-pnpm-workspace
pnpm init
mkdir apps packages
```

---

If a generator created its own pnpm-lock.yaml or node_modules inside apps/api or apps/web, delete them and run pnpm install again from the root. The root should own the lockfile.

---

how can i connect a package in packages to a package in apps?
```
pnpm --filter api add @acme/shared@workspace:*
pnpm --filter web add @acme/shared@workspace:*
```

---

```pnpm --filter @acme/shared build```: