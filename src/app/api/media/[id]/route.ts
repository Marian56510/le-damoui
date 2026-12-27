import { sql } from '@/lib/db'
export async function GET(_r: Request, c: { params: Promise<{ id: string }> }) {
  const { id } = await c.params
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 })
  const [m] = await sql`select mime, bytes from media where id = ${id}`
  return m ? new Response(new Uint8Array(m.bytes), { headers: { 'Content-Type': m.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } }) : new Response(null, { status: 404 })
}
