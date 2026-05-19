# ScanEat Printer Bridge

A small Windows tray app that receives ScanEat orders over SSE and prints them
on the restaurant's existing ESC/POS thermal printer.

## Build

Requires Node 18+, npm, and (for the installer) Inno Setup with `ISCC` on PATH.

```cmd
cd apps\printer-bridge
npm ci
npm run build          REM esbuild bundle -> dist/bundle.js
npm run package        REM pkg -> dist/scaneat-printer-bridge.exe
build\installer.iss    REM compile with ISCC manually, or:
scripts\build.cmd      REM one-shot
```

Output: `build\Output\scaneat-printer-bridge-setup.exe`

## Install

Run the installer on the restaurant's Windows PC. No admin rights required;
it installs per-user and adds a `HKCU\...\Run` registry entry so the bridge
starts automatically at login.

Once installed, an icon appears in the system tray. Right-click → "Ouvrir le
panneau de configuration" opens the local config UI in the default browser at
`http://127.0.0.1:38271/`. From there:

1. Enter the 6-character pairing code shown in the ScanEat dashboard
   (`/dashboard/printers` → "Ajouter une imprimante").
2. Pick a USB-attached Windows printer OR enter the IP:port of a LAN printer.
3. Click "Test d'impression".

The bridge now holds an SSE connection to `https://scaneat-pi.vercel.app/api/print-bridge/stream`
and prints incoming order/cancel/addendum/reprint events as they arrive.

## Files on disk

- Config: `%APPDATA%\ScanEatBridge\config.json`
- Logs:   `%APPDATA%\ScanEatBridge\logs\YYYY-MM-DD.log` (14-day rolling)
