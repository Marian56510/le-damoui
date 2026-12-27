import { guard } from '@/lib/guard'
import { Admin } from '@/pro/admin'
import { siteUrl } from '@/lib/http'
import QRCode from 'qrcode'
export const metadata = { title: 'Gestion', manifest: '/admin.webmanifest' }
export default async function Page() { const u = await guard('/admin', ['admin', 'manager']), url = siteUrl() + '/carte'; return <Admin me={u} qr={await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'Q', color: { dark: '#17221c' } })} url={url} /> }
