export type Lang = 'fr' | 'en'
export type Role = 'admin' | 'manager' | 'server' | 'kitchen'
export type Service = { name: string; open: string; last: string; close: string }
export type ModeName = 'normal' | 'busy' | 'saturated' | 'suspended'
export type Settings = {
  restaurant: { name: string; tagline_fr: string; tagline_en: string; address: string; postcode: string; city: string; lat: number; lng: number; phone: string; mobile: string; email: string; instagram: string; facebook: string; google: string; payments: string[]; legal_name: string; siren: string }
  hours: { confirmed: boolean; weekly: Record<string, Service[]> }
  reservations: { enabled: boolean; slotMinutes: number; durations: { small: number; medium: number; large: number }; maxOnlineParty: number; maxCoversPerService: number; maxCoversPerSlot: number; minNoticeMinutes: number; daysAhead: number; depositEnabled: boolean; depositFromParty: number; depositCentsPerGuest: number; reminders: boolean }
  collect: { enabled: boolean; paused: boolean; mode: ModeName; slotMinutes: number; daysAhead: number; minOrderCents: number; onsitePayment: boolean; onlinePayment: boolean; modes: Record<ModeName, { prep: number; perSlot: number; hideHeavy: boolean }> }
  features: { loyalty: boolean; giftCards: boolean; newsletter: boolean; groups: boolean; offers: boolean; reviewRequests: boolean; birthday: boolean; sms: boolean; upsell: boolean; pointsPerEuro: number }
  privacy: { retentionMonths: number }
  demo: { enabled: boolean }
  content: { hero_image: string; logo_image?: string; story_fr: string; story_en: string; place_fr: string; place_en: string; gallery: { src: string; alt_fr: string; alt_en: string }[]; photos_are_illustrations: boolean; seo_title_fr: string; seo_desc_fr: string; seo_title_en: string; seo_desc_en: string }
}
export type Opt = { id: number; name_fr: string; name_en: string; price_cents: number; available: boolean }
export type OptGroup = { id: number; name_fr: string; name_en: string; min: number; max: number; options: Opt[] }
export type Product = {
  id: number; category_id: number; name_fr: string; name_en: string; desc_fr: string; desc_en: string; price_cents: number; image_url: string | null; allergens: string[]
  vegetarian: boolean; vegan: boolean; gluten_free: boolean; origin: string; available: boolean; takeaway: boolean; dine_in: boolean; suggestion: boolean; signature: boolean; daily: boolean; heavy: boolean; upsell: boolean; is_menu: boolean; position: number; demo: boolean; groups: OptGroup[]
}
export type Category = { id: number; name_fr: string; name_en: string; position: number; visible: boolean }
export type Area = { id: number; name: string; kind: 'indoor' | 'terrace'; open: boolean; position: number }
export type Table = { id: number; area_id: number; number: string; seats: number; x: number; y: number; w: number; h: number; shape: 'square' | 'round'; state: 'free' | 'seated' | 'occupied' | 'dirty'; state_at: string; merge_id: number | null }
export type ResaStatus = 'awaiting_deposit' | 'confirmed' | 'arrived' | 'seated' | 'done' | 'cancelled' | 'no_show'
export type Resa = { id: string; ref: string; starts_at: string; ends_at: string; party: number; name: string; phone: string; email: string; notes: string; allergies: string; high_chairs: number; area_pref: 'indoor' | 'terrace' | null; occasion: string; status: ResaStatus; source: 'web' | 'phone' | 'walkin'; deposit_cents: number; deposit_status: string; tables: number[]; visits?: number; no_shows?: number }
export type OrderStatus = 'pending_payment' | 'new' | 'accepted' | 'preparing' | 'ready' | 'collected' | 'cancelled'
export type OrderItem = { name: string; qty: number; unit_cents: number; options: string[]; note: string }
export type Order = { id: string; number: number; status: OrderStatus; name: string; phone: string; email: string; notes: string; allergies: string; slot_at: string; asap: boolean; total_cents: number; discount_cents: number; payment_method: 'online' | 'onsite'; payment_status: string; refunded_cents: number; created_at: string; received_at: string | null; accepted_at: string | null; preparing_at: string | null; ready_at: string | null; collected_at: string | null; items: OrderItem[] }

export const ALLERGENS: Record<string, [string, string]> = {
  gluten: ['Gluten', 'Gluten'], crustaces: ['Crustacés', 'Crustaceans'], oeufs: ['Œufs', 'Eggs'], poisson: ['Poisson', 'Fish'], arachides: ['Arachides', 'Peanuts'], soja: ['Soja', 'Soy'], lait: ['Lait', 'Milk'],
  fruits_a_coque: ['Fruits à coque', 'Tree nuts'], celeri: ['Céleri', 'Celery'], moutarde: ['Moutarde', 'Mustard'], sesame: ['Sésame', 'Sesame'], sulfites: ['Sulfites', 'Sulphites'], lupin: ['Lupin', 'Lupin'], mollusques: ['Mollusques', 'Molluscs'],
}
export const ROLE_LABEL: Record<Role, string> = { admin: 'Administrateur', manager: 'Responsable', server: 'Serveur', kitchen: 'Cuisine' }
export const euro = (c: number, l: string = 'fr') => new Intl.NumberFormat(l === 'en' ? 'en-GB' : 'fr-FR', { style: 'currency', currency: 'EUR' }).format(c / 100)
