# Building the macOS (Apple Silicon) app

Tauri app lives in `apps/readest-app`. Run commands from the repo root with `pnpm tauri ...` (forwards to `apps/readest-app`).

## Prerequisites

- Node and pnpm (`packageManager` is `pnpm@11.1.1`)
- Rust toolchain with the host target `aarch64-apple-darwin` (`rustc -vV | grep host`)
- Xcode Command Line Tools (`xcode-select --install`)
- Install JS deps once: `pnpm install`

## Full build (DMG)

```bash
pnpm tauri build
```

This runs `beforeBuildCommand` (`pnpm build && pnpm upload-sourcemaps`), compiles Rust in release mode, then bundles:

- `target/release/bundle/macos/Readest.app`
- `target/release/bundle/dmg/Readest_<version>_aarch64.dmg`

## What went wrong on this machine

1. **DMG step failed** with `error running bundle_dmg.sh`. The `.app` was already built. A leftover temp image `target/release/bundle/macos/rw.*.dmg` and `dmg.*` folders may remain.
2. **App-only build failed after bundling** (`pnpm tauri build --bundles app`) with:
   `A public key has been found, but no private key. Make sure to set TAURI_SIGNING_PRIVATE_KEY`.
   The updater is configured with a public key in `apps/readest-app/src-tauri/tauri.conf.json`, so Tauri wants a signing key for the updater artifact (`Readest.app.tar.gz`).

## Fixes to try, in order

**1. Clean stale DMG artifacts and rebuild**

```bash
rm -f target/release/bundle/macos/rw.*.dmg
rm -rf target/release/bundle/dmg/dmg.*
pnpm tauri build
```

**2. Allow Finder automation for Terminal**

The DMG script uses `osascript` to arrange the Finder window. Grant Terminal (or your IDE) permission under
System Settings → Privacy & Security → Automation → Finder.

**3. Signing the updater artifact (release builds)**

Export the private key that matches the public key in `tauri.conf.json`:

```bash
export TAURI_SIGNING_PRIVATE_KEY="$(cat /path/to/readest.key)"
export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""   # only if the key has a password
pnpm tauri build
```

**4. Local test build without updater artifacts**

```bash
pnpm tauri build --bundles dmg --config '{"bundle":{"createUpdaterArtifacts":false}}'
```

## Other targets

- Universal (Intel + Apple Silicon): `pnpm build-macos-universial` (needs `rustup target add x86_64-apple-darwin`). It uses `.env.tauri.local` and `.env.apple-nonstore.local`.
- App Store builds: `pnpm build-macos-universial-appstore`.

## Verify

```bash
lipo -archinfo target/release/bundle/macos/Readest.app/Contents/MacOS/readest
open target/release/bundle/dmg/Readest_*_aarch64.dmg
```
