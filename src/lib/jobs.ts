import 'server-only'
import { sql } from './db'
import { getSettings } from './settings'
import { email, resaMail } from './notify'
export async function runJobs() {
  const s = await getSettings(), out = { reminders: 0, reviews: 0, purged: 0 }
  if (s.reservations.reminders) {
    // Marquage avant envoi : un double déclenchement n'envoie jamais deux rappels.
    const due = await sql`update reservations set reminder_sent_at = now() where status = 'confirmed' and reminder_sent_at is null and starts_at between now() + interval '1 hour' and now() + interval '24 hours' and created_at < now() - interval '3 hours' and not demo returning *`
    for (const r of due) { await resaMail(r, 'reminder'); out.reminders++ }
  }
  if (s.features.reviewRequests && s.restaurant.google) {
    const due = await sql`update reservations r set review_sent_at = now() from customers c where c.id = r.customer_id and c.marketing_consent and r.status = 'done' and r.review_sent_at is null and r.ends_at between now() - interval '3 days' and now() - interval '3 hours' and not r.demo returning r.*`
    for (const r of due) { await email(r.email, r.locale === 'en' ? 'How was your meal?' : 'Comment s’est passé votre repas ?', 'review', [r.locale === 'en' ? 'Your feedback helps us a lot.' : 'Votre avis nous aide beaucoup.'], [r.locale === 'en' ? 'Leave a review' : 'Laisser un avis', s.restaurant.google]); out.reviews++ }
  }
  if (s.features.birthday) {
    const due = await sql`select c.email, c.name from customers c where c.marketing_consent and c.email is not null and to_char(c.birthday, 'MMDD') = to_char(now() at time zone 'Europe/Paris', 'MMDD') and extract(hour from now() at time zone 'Europe/Paris') >= 9 and not exists (select 1 from outbox o where o.recipient = c.email and o.kind = 'birthday' and o.created_at > now() - interval '300 days')`
    for (const c of due) await email(c.email, 'Bon anniversaire !', 'birthday', [`Bonjour ${c.name},`, 'Toute l’équipe de Dam’Oui vous souhaite un bel anniversaire. Venez le fêter avec nous.'])
  }
  const m = s.privacy.retentionMonths
  const a = await sql`update reservations set name = 'Anonymisé', phone = '', email = '', notes = '', allergies = '', occasion = '', customer_id = null where starts_at < now() - make_interval(months => ${m}) and name <> 'Anonymisé'`
  const b = await sql`update orders set name = 'Anonymisé', phone = '', email = '', notes = '', allergies = '', customer_id = null where slot_at < now() - make_interval(months => ${m}) and name <> 'Anonymisé'`
  await sql`delete from customers c where created_at < now() - make_interval(months => ${m}) and not exists (select 1 from reservations r where r.customer_id = c.id) and not exists (select 1 from orders o where o.customer_id = c.id)`
  await sql`delete from outbox where created_at < now() - interval '90 days'`; await sql`delete from waitlist where wanted_date < current_date - 30`; await sql`delete from requests where created_at < now() - make_interval(months => ${m})`
  await sql`update orders set status = 'cancelled', cancelled_at = now(), cancel_reason = 'Paiement non finalisé' where status = 'pending_payment' and created_at < now() - interval '2 hours'`
  out.purged = a.count + b.count
  return out
}
