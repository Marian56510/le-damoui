import { handler, json } from '@/lib/http'
import { need, sameOrigin } from '@/lib/auth'
import { sql, AppError } from '@/lib/db'
const sig = (b: Buffer) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'image/jpeg' : b.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : b.subarray(1, 4).toString() === 'PNG' ? 'image/png' : null
export const POST = handler(async (r: Request) => {
  await sameOrigin(); await need('admin', 'manager')
  const f = await r.formData(), file = f.get('file')
  if (!(file instanceof File) || file.size > 3_500_000) throw new AppError('Photo absente ou trop lourde (3,5 Mo maximum).')
  if (f.get('rights_ok') !== 'true') throw new AppError('Confirmez que vous avez le droit d’utiliser cette photo.')
  const b = Buffer.from(await file.arrayBuffer()), mime = sig(b)
  if (!mime) throw new AppError('Format non reconnu. Utilisez une photo JPEG, PNG ou WebP.')
  const [m] = await sql`insert into media (name, alt, mime, bytes, rights) values (${file.name.slice(0, 120)}, ${String(f.get('alt') || '').slice(0, 200)}, ${mime}, ${b}, ${String(f.get('rights') || '').slice(0, 200)}) returning id`
  return json({ id: m.id, url: '/api/media/' + m.id })
})
