#!/usr/bin/env node
// Publish a printer-bridge release to Supabase Storage.
// Usage:
//   node scripts/publish-release.cjs <path-to-exe> <version> ["release notes"]
//
// Env required:
//   SUPABASE_URL                 e.g. https://rgehwmaqzcghufkbzgia.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY    long JWT from project settings
//
// What it does:
// 1) Uploads the .exe to print-bridge-releases/scaneat-printer-bridge-setup-<version>.exe
// 2) Computes its SHA-256
// 3) Writes a latest.json manifest into the same bucket — this is what
//    /api/print-bridge/latest serves.

const fs = require('node:fs')
const crypto = require('node:crypto')
const path = require('node:path')

const SUPA = process.env.SUPABASE_URL
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!SUPA || !KEY) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required in env.')
  process.exit(1)
}

const exePath = process.argv[2]
const version = process.argv[3]
const notes = process.argv[4] ?? ''

if (!exePath || !version) {
  console.error('Usage: node scripts/publish-release.cjs <path-to-exe> <version> [notes]')
  process.exit(1)
}
if (!fs.existsSync(exePath)) {
  console.error(`File not found: ${exePath}`)
  process.exit(1)
}

const exeBuf = fs.readFileSync(exePath)
const sha256 = crypto.createHash('sha256').update(exeBuf).digest('hex')
const filename = `scaneat-printer-bridge-setup-${version}.exe`
const bucket = 'print-bridge-releases'

async function upload(name, body, contentType) {
  const url = `${SUPA}/storage/v1/object/${bucket}/${name}`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KEY}`,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body,
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`upload failed (${res.status}): ${t}`)
  }
}

async function main() {
  console.log(`Uploading ${filename} (${(exeBuf.length / 1024 / 1024).toFixed(1)} MB)...`)
  await upload(filename, exeBuf, 'application/octet-stream')

  const manifest = {
    version,
    url: `${SUPA}/storage/v1/object/public/${bucket}/${filename}`,
    sha256,
    published_at: new Date().toISOString(),
    notes: notes || null,
  }
  console.log('Writing latest.json...')
  await upload('latest.json', JSON.stringify(manifest, null, 2), 'application/json')

  console.log('\nDone.')
  console.log(`  URL:    ${manifest.url}`)
  console.log(`  SHA256: ${sha256}`)
  console.log(`  Manifest: ${SUPA}/storage/v1/object/public/${bucket}/latest.json`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
