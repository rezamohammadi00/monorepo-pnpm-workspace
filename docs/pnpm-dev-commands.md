# Commands for daily development

## Install and clean

```bash
pnpm i                          # install everything (run from root)
pnpm i --frozen-lockfile        # install exactly what the lockfile says (CI)
pnpm store prune                # clean unused packages from the global store
```

Full reset when things get weird (Windows):

```bash
rmdir /s /q node_modules
rmdir /s /q apps\api\node_modules
rmdir /s /q apps\web\node_modules
rmdir /s /q packages\shared\node_modules
pnpm i
```

## Add, remove, update dependencies

```bash
pnpm --filter api add <lib>             # add to one package
pnpm --filter web add -D <lib>          # add as dev dependency
pnpm --filter api remove <lib>          # remove from one package
pnpm add -D -w <lib>                    # add to the root (-w = workspace root)
pnpm --filter api add @acme/shared@workspace:*   # link local package
pnpm update --latest --interactive -r   # choose which dependencies to update
pnpm outdated -r                        # list outdated dependencies
```

## Run scripts

```bash
pnpm dev                                # run everything (root script)
pnpm build                              # build everything, in dependency order
pnpm --filter api dev                   # run only the API
pnpm --filter web dev                   # run only the front
pnpm --filter @acme/shared build        # build only shared
pnpm -r test                            # run tests in every package
pnpm -r lint                            # run lint in every package
```

`--filter` accepts the package name (`api`, `web`, `@acme/shared`) as written in its `package.json`.

## Filter tricks

```bash
pnpm --filter "...web" build            # web and everything it depends on
pnpm --filter "...[origin/main]" test   # only packages changed since main
pnpm --filter "./apps/*" build          # every package inside apps/
```

## Inspect and debug

```bash
pnpm ls -r --depth 0                    # list direct dependencies of every package
pnpm why <lib>                          # explain why a library is installed
pnpm --filter web exec next --version   # run a package's local binary
pnpm -r exec pwd                        # run any command in every package
pnpm -v                                 # pnpm version
node -v                                 # Node version
```

## Run one-off tools

```bash
pnpm dlx @nestjs/cli new api            # download and run a tool without installing it
pnpm --filter api exec nest generate module users
pnpm --filter api exec nest generate controller users
pnpm --filter api exec nest generate service users
```

## Git basics

```bash
git status
git add .
git commit -m "message"
git log --oneline
```

## Quick recovery guide

| Problem | Command |
|---|---|
| Next behaves strangely | `rmdir /s /q apps\web\.next` |
| Stale shared types | `pnpm --filter @acme/shared build` |
| Port already in use | Find and stop the `node.exe` in Task Manager, or change the port |
| Missing dependency error | `pnpm --filter <pkg> add <lib>` |
| Lockfile out of sync | `pnpm i` |

## The five to remember

1. `pnpm i`
2. `pnpm dev`
3. `pnpm build`
4. `pnpm --filter <pkg> add <lib>`
5. `pnpm --filter <pkg> <script>`
