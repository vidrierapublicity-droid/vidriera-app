'use client'
import { createClient } from '@/lib/supabase/client'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_INPUT_BYTES = 15 * 1024 * 1024

export const IMAGE_ACCEPT = ACCEPTED.join(',')

/** Achica la foto en el navegador (así se sube rápido y la página carga liviana). */
async function shrink(file: File, maxSide: number): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('No pudimos leer esa imagen. Probá con una foto JPG o PNG.')
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No pudimos procesar la imagen en este navegador.')
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86))
  if (blob && blob.type === 'image/webp') return blob
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88))
  if (!jpeg) throw new Error('No pudimos procesar la imagen.')
  return jpeg
}

/**
 * Sube una foto al bucket "media" en pages/<id de página>/<archivo> y devuelve
 * la ruta para guardar en la página o en el producto. Las reglas de Storage
 * solo dejan subir a quien puede editar esa página.
 */
export async function uploadPageImage(pageId: string, file: File, maxSide = 1000): Promise<string> {
  if (!ACCEPTED.includes(file.type)) throw new Error('Subí una imagen JPG, PNG, WEBP o GIF.')
  if (file.size > MAX_INPUT_BYTES) throw new Error('La foto pesa demasiado (máximo 15 MB).')
  const blob = await shrink(file, maxSide)
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `pages/${pageId}/${crypto.randomUUID()}.${ext}`
  const supabase = createClient()
  const { error } = await supabase.storage.from('media').upload(path, blob, {
    contentType: blob.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw new Error('No pudimos subir la foto. Probá de nuevo.')
  return path
}
