import { createClient } from './client'

export async function uploadMenuImage(
  restaurantId: string,
  file: File,
): Promise<{ url: string; path: string } | { error: string }> {
  const supabase = createClient()

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    return { error: 'Unsupported image format' }
  }
  if (file.size > 5 * 1024 * 1024) {
    return { error: 'Image must be under 5 MB' }
  }

  const path = `${restaurantId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage
    .from('menu-images')
    .upload(path, file, { cacheControl: '3600', upsert: false })

  if (error) return { error: error.message }

  const { data: pub } = supabase.storage.from('menu-images').getPublicUrl(path)
  return { url: pub.publicUrl, path }
}

export async function deleteMenuImage(path: string) {
  const supabase = createClient()
  return supabase.storage.from('menu-images').remove([path])
}
