export const TZ = 'Europe/Paris'
const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
function p(d: Date) { const o: Record<string, string> = {}; for (const x of parts.formatToParts(d)) o[x.type] = x.value; return o }
export const dayOf = (d: Date | string) => { const o = p(new Date(d)); return `${o.year}-${o.month}-${o.day}` }
export const timeOf = (d: Date | string) => { const o = p(new Date(d)); return `${o.hour}:${o.minute}` }
export const today = () => dayOf(new Date())
/** Heure murale de Paris → instant UTC (gère l'heure d'été). */
export function at(day: string, time: string): Date {
  const guess = Date.parse(`${day}T${time}:00Z`)
  const shift = (t: number) => { const o = p(new Date(t)); return Date.parse(`${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}:${o.second}Z`) - t }
  const first = guess - shift(guess)
  return new Date(guess - shift(first))
}
export const addDays = (day: string, n: number) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10)
export const weekday = (day: string) => new Date(day + 'T12:00:00Z').getUTCDay()
export const addMin = (d: Date, m: number) => new Date(d.getTime() + m * 6e4)
export const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const longDate = (d: Date | string, l = 'fr') => new Intl.DateTimeFormat(l === 'en' ? 'en-GB' : 'fr-FR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d))
export const shortDate = (d: Date | string) => new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, day: '2-digit', month: '2-digit' }).format(new Date(d))
