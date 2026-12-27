import ExcelJS from 'exceljs'
import { handler } from '@/lib/http'
import { need } from '@/lib/auth'
import { sql, AppError } from '@/lib/db'
import { addDays, at, today } from '@/lib/time'
type Row = Record<string, string | number | null>
const Q: Record<string, (from: Date) => Promise<readonly Row[]>> = {
  commandes: f => sql<Row[]>`select number as "Numéro", to_char(slot_at at time zone 'Europe/Paris', 'YYYY-MM-DD') as "Date de retrait", to_char(slot_at at time zone 'Europe/Paris', 'HH24:MI') as "Heure", status as "Statut", name as "Client", total_cents / 100.0 as "Total (€)", discount_cents / 100.0 as "Remise (€)", refunded_cents / 100.0 as "Remboursé (€)", payment_method as "Paiement", payment_status as "État du paiement", promo_code as "Code promo", case when demo then 'oui' else '' end as "Démonstration" from orders where slot_at >= ${f} and status <> 'pending_payment' order by slot_at`,
  reservations: f => sql<Row[]>`select ref as "Référence", to_char(starts_at at time zone 'Europe/Paris', 'YYYY-MM-DD') as "Date", to_char(starts_at at time zone 'Europe/Paris', 'HH24:MI') as "Heure", party as "Couverts", name as "Client", phone as "Téléphone", status as "Statut", source as "Origine", case when demo then 'oui' else '' end as "Démonstration" from reservations where starts_at >= ${f} order by starts_at`,
  ventes: f => sql<Row[]>`select i.name as "Plat", sum(i.qty)::int as "Quantité", sum(i.qty * i.unit_cents) / 100.0 as "Ventes avant remise (€)" from order_items i join orders o on o.id = i.order_id where o.slot_at >= ${f} and o.status not in ('cancelled','pending_payment') group by 1 order by 2 desc`,
  newsletter: () => sql<Row[]>`select email as "E-mail", to_char(consent_at, 'YYYY-MM-DD HH24:MI') as "Accord donné le" from newsletter order by consent_at`,
}
// Neutralise les formules : un nom de client ne doit jamais s'exécuter dans un tableur.
const safe = (v: unknown) => typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : v
export const GET = handler(async (r: Request, c: { params: Promise<{ name: string }> }) => {
  await need('admin', 'manager')
  const [name, ext] = (await c.params).name.split('.'), q = Object.hasOwn(Q, name) ? Q[name] : null
  if (!q || !['csv', 'xlsx'].includes(ext)) throw new AppError('Export inconnu.', 404)
  const days = Math.min(1100, Number(new URL(r.url).searchParams.get('days')) || 30)
  const rows = (await q(at(addDays(today(), -days + 1), '00:00'))).map(x => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, /€/.test(k) && v !== null ? Number(v) : safe(v)])))
  const cols = rows.length ? Object.keys(rows[0]) : ['Aucune donnée'], file = `damoui-${name}-${today()}.${ext}`
  const head = { 'Content-Disposition': `attachment; filename="${file}"`, 'Cache-Control': 'no-store' }
  if (ext === 'csv') {
    const cell = (v: unknown) => { const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
    return new Response('\ufeff' + [cols, ...rows.map(x => cols.map(k => x[k]))].map(l => l.map(cell).join(';')).join('\r\n'), { headers: { ...head, 'Content-Type': 'text/csv; charset=utf-8' } })
  }
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = cols.map(k => ({ header: k, key: k, width: Math.max(14, k.length + 3), style: /€/.test(k) ? { numFmt: '#,##0.00 "€"' } : {} })); ws.addRows(rows); ws.getRow(1).font = { bold: true }
  return new Response(new Uint8Array(await wb.xlsx.writeBuffer() as ArrayBuffer), { headers: { ...head, 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } })
})
