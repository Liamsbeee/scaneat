// One-shot uploader: pushes every PNG in ./menu-template-media to the
// Supabase Storage bucket `menu-template-media`. Reads credentials from
// .env.local. Idempotent — upsert: true overwrites prior uploads.

import { createClient } from '@supabase/supabase-js'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Parse .env.local manually so we don't need a dotenv dep for one script.
const env = Object.fromEntries(
  (await readFile('.env.local', 'utf8'))
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('#') && l.includes('='))
    .map(l => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
    }),
)

const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const DIR = 'menu-template-media'
const files = (await readdir(DIR)).filter(f => f.endsWith('.png'))
console.log(`Uploading ${files.length} files to bucket menu-template-media…`)

let ok = 0
let fail = 0
for (const file of files) {
  const buf = await readFile(join(DIR, file))
  const { error } = await admin.storage
    .from('menu-template-media')
    .upload(file, buf, { contentType: 'image/png', upsert: true })
  if (error) {
    console.error(`\n  ✗ ${file}: ${error.message}`)
    fail++
  } else {
    process.stdout.write('.')
    ok++
  }
}
console.log(`\nDone. ${ok} ok, ${fail} failed.`)

// Regenerate the slug list so morocco.ts auto-picks up new uploads on next build.
const slugs = files.map(f => f.replace(/\.png$/, '')).sort()
await writeFile(
  'src/lib/menu-templates/morocco.photos.json',
  JSON.stringify(slugs, null, 2) + '\n',
)
console.log(`Wrote src/lib/menu-templates/morocco.photos.json (${slugs.length} slugs).`)
