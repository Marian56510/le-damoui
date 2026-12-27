import 'server-only'
import { sql } from './db'
import { siteUrl } from './http'
import { getSettings } from './settings'
import { longDate, timeOf } from './time'
import { euro } from './types'
type Row = Record<string, any> // eslint-disable-line
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

function html(title: string, lines: string[], cta?: [string, string], foot = '') {
  return `<!doctype html><body style="margin:0;background:#ece3dc;font-family:Helvetica,Arial,sans-serif;color:#1c2a22"><div style="max-width:520px;margin:0 auto;padding:32px 20px"><p style="font:italic 26px Georgia,serif;color:#d92c1f;margin:0 0 20px">Dam’Oui</p><div style="background:#fff;padding:28px;border-radius:14px"><h1 style="font:400 24px Georgia,serif;margin:0 0 14px">${esc(title)}</h1>${lines.map(l => `<p style="line-height:1.55;margin:0 0 10px">${esc(l)}</p>`).join('')}${cta ? `<p style="margin:22px 0 0"><a href="${cta[1]}" style="background:#1c2a22;color:#fff;padding:13px 20px;border-radius:99px;text-decoration:none;display:inline-block">${esc(cta[0])}</a></p>` : ''}</div><p style="font-size:12px;color:#5c675f;line-height:1.5;margin:18px 4px">15 rue du Général de Gaulle, 56510 Saint-Pierre-Quiberon · 02 97 36 79 31${foot ? '<br>' + foot : ''}</p></div>`
}
async function log(channel: 'email' | 'sms', to: string, subject: string, body: string, kind: string, status: string, error?: string) {
  await sql`insert into outbox (channel, recipient, subject, body, kind, status, error) values (${channel}, ${to}, ${subject}, ${body}, ${kind}, ${status}, ${error ?? null})`
}
export async function email(to: string, subject: string, kind: string, lines: string[], cta?: [string, string], foot?: string) {
  if (!to) return
  const text = lines.join('\n') + (cta ? `\n${cta[0]} : ${cta[1]}` : '')
  const key = process.env.RESEND_API_KEY
  if (!key) return log('email', to, subject, text, kind, 'simulated')
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000), body: JSON.stringify({ from: process.env.EMAIL_FROM || "Dam'Oui <onboarding@resend.dev>", to, subject, html: html(subject, lines, cta, foot), text }) })
    await log('email', to, subject, text, kind, r.ok ? 'sent' : 'failed', r.ok ? undefined : (await r.text()).slice(0, 300))
  } catch (e) { await log('email', to, subject, text, kind, 'failed', String(e).slice(0, 300)) }
}
export async function sms(to: string, body: string, kind: string) {
  if (!to || !(await getSettings()).features.sms) return
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: tok, TWILIO_FROM: from } = process.env
  if (!sid || !tok || !from) return log('sms', to, '', body, kind, 'simulated')
  try {
    const num = to.replace(/[\s.-]/g, '').replace(/^0/, '+33')
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${tok}`).toString('base64') }, signal: AbortSignal.timeout(8000), body: new URLSearchParams({ To: num, From: from, Body: body }) })
    await log('sms', to, '', body, kind, r.ok ? 'sent' : 'failed', r.ok ? undefined : (await r.text()).slice(0, 300))
  } catch (e) { await log('sms', to, '', body, kind, 'failed', String(e).slice(0, 300)) }
}
const link = (l: string, p: string) => siteUrl() + (l === 'en' ? '/en' : '') + p

export async function resaMail(r: Row, kind: 'confirmed' | 'changed' | 'cancelled' | 'reminder') {
  const en = r.locale === 'en', when = `${longDate(r.starts_at, r.locale)} ${en ? 'at' : 'à'} ${timeOf(r.starts_at)}`
  const T = en ? { confirmed: 'Your table is booked', changed: 'Your booking has been changed', cancelled: 'Your booking is cancelled', reminder: 'See you soon at Dam’Oui' } : { confirmed: 'Votre table est réservée', changed: 'Votre réservation est modifiée', cancelled: 'Votre réservation est annulée', reminder: 'À très vite chez Dam’Oui' }
  const lines = [`${en ? 'Hello' : 'Bonjour'} ${r.name},`, `${when}, ${r.party} ${en ? 'guests' : r.party > 1 ? 'personnes' : 'personne'}. ${en ? 'Reference' : 'Référence'} ${r.ref}.`]
  if (r.allergies && kind !== 'cancelled') lines.push(`${en ? 'Allergies noted' : 'Allergies signalées'} : ${r.allergies}`)
  await email(r.email, T[kind], 'reservation_' + kind, lines, kind === 'cancelled' ? undefined : [en ? 'Change or cancel' : 'Modifier ou annuler', link(r.locale, `/reservation/${r.token}`)])
  if (kind !== 'changed') await sms(r.phone, `Dam'Oui : ${T[kind]}. ${when}, ${r.party} p. ${link(r.locale, `/reservation/${r.token}`)}`, 'reservation_' + kind)
}
export async function orderMail(o: Row, kind: 'received' | 'ready' | 'cancelled' | 'refunded') {
  const en = o.locale === 'en', t = timeOf(o.slot_at), url = link(o.locale, `/commande/${o.token}`)
  const S = en ? { received: `Order no. ${o.number} received`, ready: `Order no. ${o.number} is ready`, cancelled: `Order no. ${o.number} cancelled`, refunded: `Order no. ${o.number} refunded` } : { received: `Commande n° ${o.number} bien reçue`, ready: `Votre commande n° ${o.number} est prête`, cancelled: `Commande n° ${o.number} annulée`, refunded: `Commande n° ${o.number} remboursée` }
  const L = { received: en ? `Pick-up ${longDate(o.slot_at, 'en')} at ${t}. Total ${euro(o.total_cents, 'en')}.` : `Retrait ${longDate(o.slot_at)} à ${t}. Total ${euro(o.total_cents)}.`, ready: en ? 'It is waiting for you at the counter.' : 'Elle vous attend au comptoir.', cancelled: o.cancel_reason || (en ? 'Call us if you have any question.' : 'Appelez-nous pour toute question.'), refunded: en ? 'The refund reaches your account within a few days.' : 'Le remboursement arrive sur votre compte sous quelques jours.' }
  await email(o.email, S[kind], 'order_' + kind, [`${en ? 'Hello' : 'Bonjour'} ${o.name},`, L[kind]], [en ? 'Track my order' : 'Suivre ma commande', url])
  if (kind === 'ready') await sms(o.phone, `Dam'Oui : ${S.ready}. ${L.ready}`, 'order_ready')
}
