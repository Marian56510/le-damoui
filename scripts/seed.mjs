// Données initiales. Sources publiques : voir docs/RECHERCHE.md.
// Tout ce qui n'est pas sourcé (carte, prix, plan de salle, créneaux) porte demo = true ou « à confirmer ».
import { scryptSync, randomBytes } from 'node:crypto'

const hash = p => { const s = randomBytes(16); return `scrypt$${s.toString('hex')}$${scryptSync(p, s, 64).toString('hex')}` }
const tok = () => randomBytes(24).toString('base64url')

export async function seed(sql, env) {
  const lunch = { name: 'Déjeuner', open: '12:00', last: '13:45', close: '15:00' }
  const dinner = { name: 'Dîner', open: '19:00', last: '21:15', close: '23:00' }
  const settings = {
    restaurant: {
      name: "Dam'Oui", tagline_fr: 'Une cuisine de saison et des saveurs d’ailleurs, sur la presqu’île de Quiberon.', tagline_en: 'Seasonal cooking and flavours from elsewhere, on the Quiberon peninsula.',
      address: '15 rue du Général de Gaulle', postcode: '56510', city: 'Saint-Pierre-Quiberon', lat: 47.5202446, lng: -3.1294643,
      phone: '02 97 36 79 31', mobile: '06 28 54 37 46', email: 'contact@damoui.fr',
      instagram: 'https://www.instagram.com/dam.oui_spq/', facebook: 'https://www.facebook.com/people/Damoui/100089907412552/', google: '',
      payments: ['Carte bancaire', 'Espèces', 'Chèques-Vacances'], legal_name: "DAM'OUI", siren: '918 415 258',
    },
    hours: { confirmed: false, weekly: { 1: [lunch], 2: [], 3: [lunch, dinner], 4: [lunch, dinner], 5: [lunch, dinner], 6: [lunch, dinner], 0: [lunch, dinner] } },
    reservations: { enabled: true, slotMinutes: 15, durations: { small: 90, medium: 105, large: 135 }, maxOnlineParty: 8, maxCoversPerService: 60, maxCoversPerSlot: 16, minNoticeMinutes: 60, daysAhead: 60, depositEnabled: false, depositFromParty: 6, depositCentsPerGuest: 1000, reminders: true },
    collect: { enabled: true, paused: false, mode: 'normal', slotMinutes: 15, daysAhead: 3, minOrderCents: 1000, onsitePayment: true, onlinePayment: true, modes: { normal: { prep: 20, perSlot: 5, hideHeavy: false }, busy: { prep: 35, perSlot: 3, hideHeavy: false }, saturated: { prep: 55, perSlot: 2, hideHeavy: true }, suspended: { prep: 0, perSlot: 0, hideHeavy: false } } },
    features: { loyalty: true, giftCards: true, newsletter: true, groups: true, offers: true, reviewRequests: false, birthday: false, sms: false, upsell: true, pointsPerEuro: 1 },
    privacy: { retentionMonths: 24 },
    demo: { enabled: true },
    content: {
      hero_image: '/photos/salle.jpg',
      story_fr: 'Autodidacte, Ferdinand Bakha a longtemps enchaîné les saisons sur la presqu’île avant d’ouvrir sa propre enseigne en février 2023. Chez Dam’Oui, il cuisine des recettes traditionnelles avec une touche personnelle et des saveurs venues d’ailleurs.',
      story_en: 'Self-taught, Ferdinand Bakha worked season after season on the peninsula before opening his own place in February 2023. At Dam’Oui he cooks traditional recipes with a personal touch and flavours from further afield.',
      place_fr: 'Une salle baignée de lumière, des teintes naturelles, du lierre qui tombe du plafond et une cuisine semi-ouverte. Dehors, une petite terrasse.',
      place_en: 'A light-filled room, natural tones, ivy trailing from the ceiling and a half-open kitchen. Outside, a small terrace.',
      gallery: [
        { src: '/photos/deco-niche.jpg', alt_fr: 'Niche de pierre éclairée dans un mur à la chaux', alt_en: 'Lit stone niche in a lime-washed wall' }, { src: '/photos/table.jpg', alt_fr: 'Assiette dressée sur une table de restaurant', alt_en: 'Plated dish on a restaurant table' },
        { src: '/photos/brioche.jpg', alt_fr: 'Brioche perdue aux fruits', alt_en: 'French toast with fruit' }, { src: '/photos/deco-lampe.jpg', alt_fr: 'Suspension en fibres tressées au milieu du lierre', alt_en: 'Woven pendant lamp among the ivy' },
        { src: '/photos/saumon.jpg', alt_fr: 'Saumon doré et petits légumes', alt_en: 'Seared salmon with vegetables' }, { src: '/photos/mains.jpg', alt_fr: 'Herbes fraîches ciselées en cuisine', alt_en: 'Fresh herbs being chopped' },
        { src: '/photos/deco-table.jpg', alt_fr: 'Bouquet séché dans un flacon ambré', alt_en: 'Dried flowers in an amber bottle' }, { src: '/photos/cocktails.jpg', alt_fr: 'Trois cocktails sur le comptoir', alt_en: 'Three cocktails on the bar' },
      ],
      photos_are_illustrations: true,
      seo_title_fr: "Dam'Oui, restaurant à Saint-Pierre-Quiberon", seo_desc_fr: "Restaurant de cuisine traditionnelle et de saison à Saint-Pierre-Quiberon, sur la presqu'île de Quiberon. Réservez une table ou commandez vos plats à emporter.",
      seo_title_en: "Dam'Oui, restaurant in Saint-Pierre-Quiberon", seo_desc_en: 'Home-made seasonal cooking in Saint-Pierre-Quiberon, on the Quiberon peninsula. Book a table or order takeaway.',
    },
  }
  for (const [k, v] of Object.entries(settings)) await sql`insert into settings (key, value) values (${k}, ${sql.json(v)})`

  const roles = [['Administrateur', 'admin@demo.damoui', 'admin', 'SEED_ADMIN_PASSWORD'], ['Responsable', 'responsable@demo.damoui', 'manager', 'SEED_MANAGER_PASSWORD'], ['Salle', 'salle@demo.damoui', 'server', 'SEED_SERVER_PASSWORD'], ['Cuisine', 'cuisine@demo.damoui', 'kitchen', 'SEED_KITCHEN_PASSWORD']]
  for (const [name, email, role, key] of roles) {
    let p = env[key]
    if (!p) { p = randomBytes(9).toString('base64url'); if (!env.VERCEL) console.log(`compte ${email} : ${p}`) }
    await sql`insert into staff (name, email, role, pass_hash) values (${name}, ${email}, ${role}, ${hash(p)})`
  }

  // Extraits d'avis publiés, cités mot pour mot avec leur source.
  const pf = 'https://www.petitfute.com/v9618-saint-pierre-quiberon-56510/c1165-restaurants/c4-cuisine-francaise/2054970-dam-oui.html', ms = 'https://mapstr.com/place/x56fja5t5w'
  const reviews = [
    ['Jean-Pierre R.', 'Accueil chaleureux, service parfait, excellent rapport qualité prix, très belles présentations des entrées aux desserts', 'Google, via Petit Futé', pf, '2025-06-01'],
    ['Ulrich J.', 'Produits frais, fait maison nous nous sommes régalés', 'Google, via Petit Futé', pf, '2025-05-30'],
    ['Lucas', 'Gentil, réactif, cuisine recherchée très bonne rien à dire !', 'Google, via Petit Futé', pf, '2025-06-01'],
    ['Justine E.', 'Je recommande ce restaurant les yeux fermés, cuisine copieuse', 'Google, via Petit Futé', pf, '2025-05-30'],
    ['@baba.mrchd', 'Bon petit bistrot bobo avec des plats simples mais très bons penchant fortement sur la street food.', 'Mapstr', ms, null],
  ]
  let i = 0
  for (const r of reviews) await sql`insert into reviews (author, quote, source, url, reviewed_on, position) values (${r[0]}, ${r[1]}, ${r[2]}, ${r[3]}, ${r[4]}, ${i++})`

  // ---- Carte de DÉMONSTRATION (plats inspirés des avis publics ; intitulés et prix fictifs) ----
  const cats = {}
  for (const [k, fr, en] of [['formules', 'Formules', 'Set menus'], ['partager', 'À partager', 'To share'], ['entrees', 'Entrées', 'Starters'], ['burgers', 'Burgers', 'Burgers'], ['plats', 'Plats', 'Mains'], ['desserts', 'Desserts', 'Desserts'], ['boissons', 'Boissons', 'Drinks']]) {
    const [c] = await sql`insert into categories (name_fr, name_en, position) values (${fr}, ${en}, ${Object.keys(cats).length}) returning id`; cats[k] = c.id
  }
  const cuisson = ['Cuisson', 'Cooking', 1, 1, [['À point', 'Medium', 0], ['Bien cuit', 'Well done', 0]]]
  const plus = ['Suppléments', 'Extras', 0, 3, [['Cheddar', 'Cheddar', 150], ['Lard fumé', 'Smoked bacon', 200], ['Steak en plus', 'Extra patty', 350], ['Œuf au plat', 'Fried egg', 150]]]
  const side = ['Accompagnement', 'Side', 1, 1, [['Frites maison', 'House fries', 0], ['Salade verte', 'Green salad', 0]]]
  const P = [
    ['formules', 'Formule du midi', 'Lunch set', 'Un burger et un dessert au choix.', 'One burger and one dessert of your choice.', 2150, null, ['gluten', 'lait', 'oeufs'], { is_menu: true, position: 0 }, [['Votre burger', 'Your burger', 1, 1, [['Smash Dam’Oui', 'Dam’Oui smash', 0], ['Smash bacon', 'Bacon smash', 150], ['Burger végétarien', 'Veggie burger', 0]]], ['Votre dessert', 'Your dessert', 1, 1, [['Brookie', 'Brookie', 0], ['Panna cotta fraise', 'Strawberry panna cotta', 0]]]]],
    ['formules', 'Menu enfant', 'Kids’ menu', 'Petit burger, frites et compote.', 'Small burger, fries and fruit compote.', 1050, null, ['gluten', 'lait'], { is_menu: true }, [['Boisson', 'Drink', 1, 1, [['Sirop à l’eau', 'Cordial', 0], ['Jus de pomme', 'Apple juice', 0]]]]],
    ['partager', 'Poulet croustillant', 'Crispy chicken', 'Aiguillettes marinées et panées, sauce au citron.', 'Marinated breaded tenders, lemon sauce.', 950, 'poulet', ['gluten', 'oeufs', 'lait'], { upsell: true, heavy: true }],
    ['partager', 'Frites au parmesan', 'Parmesan fries', 'Frites maison, parmesan râpé et persil.', 'House fries, grated parmesan and parsley.', 650, 'frites', ['lait'], { upsell: true, vegetarian: true, gluten_free: true }],
    ['entrees', 'Burrata, mangue et avocat', 'Burrata, mango and avocado', 'Burrata crémeuse, mangue mûre, avocat et huile d’herbes.', 'Creamy burrata, ripe mango, avocado and herb oil.', 1250, null, ['lait'], { signature: true, suggestion: true, vegetarian: true, gluten_free: true }],
    ['entrees', 'Tartare de saumon', 'Salmon tartare', 'Saumon coupé au couteau, citron vert et aneth.', 'Hand-cut salmon, lime and dill.', 1350, null, ['poisson', 'moutarde'], { signature: true, takeaway: false, gluten_free: true }],
    ['burgers', 'Smash Dam’Oui', 'Dam’Oui smash', 'Deux steaks smashés, cheddar fondu, pickles et sauce maison dans un pain brioché.', 'Two smashed patties, melted cheddar, pickles and house sauce in a brioche bun.', 1590, 'smash', ['gluten', 'lait', 'oeufs', 'moutarde', 'sesame'], { signature: true, suggestion: true, origin: '' }, [cuisson, side, plus]],
    ['burgers', 'Smash bacon', 'Bacon smash', 'Deux steaks smashés, lard fumé, cheddar et oignons confits.', 'Two smashed patties, smoked bacon, cheddar and slow-cooked onions.', 1690, 'bacon', ['gluten', 'lait', 'oeufs', 'moutarde'], {}, [cuisson, side, plus]],
    ['burgers', 'Burger végétarien', 'Veggie burger', 'Galette de légumes, fromage frais aux herbes et roquette.', 'Vegetable patty, herbed cream cheese and rocket.', 1490, null, ['gluten', 'lait', 'oeufs'], { vegetarian: true }, [side]],
    ['plats', 'Saumon doré, petits légumes', 'Seared salmon, spring vegetables', 'Pavé de saumon saisi sur la peau, légumes de saison.', 'Skin-seared salmon, seasonal vegetables.', 1950, 'saumon', ['poisson', 'lait'], { daily: true, gluten_free: true }],
    ['plats', 'Onglet, frites maison', 'Hanger steak, house fries', 'Onglet grillé, beurre aux herbes, frites maison.', 'Grilled hanger steak, herb butter, house fries.', 2100, 'onglet', ['lait'], { heavy: true, gluten_free: true }, [['Cuisson', 'Cooking', 1, 1, [['Saignant', 'Rare', 0], ['À point', 'Medium', 0], ['Bien cuit', 'Well done', 0]]]]],
    ['plats', 'Bol du jardin', 'Garden bowl', 'Pois chiches, patate douce, avocat, chou rouge et graines.', 'Chickpeas, sweet potato, avocado, red cabbage and seeds.', 1450, 'bowl', ['sesame'], { vegetarian: true, vegan: true, gluten_free: true, suggestion: true }],
    ['desserts', 'Brookie', 'Brookie', 'Moitié brownie, moitié cookie, servi tiède.', 'Half brownie, half cookie, served warm.', 750, 'brownie', ['gluten', 'lait', 'oeufs'], { signature: true, upsell: true, vegetarian: true }],
    ['desserts', 'Brioche perdue', 'Brioche French toast', 'Brioche dorée au beurre, fruits et caramel.', 'Butter-fried brioche, fruit and caramel.', 850, 'brioche', ['gluten', 'lait', 'oeufs'], { vegetarian: true }],
    ['desserts', 'Panna cotta fraise', 'Strawberry panna cotta', 'Crème vanille et fraises fraîches.', 'Vanilla cream and fresh strawberries.', 700, 'panna', ['lait'], { gluten_free: true, upsell: true }],
    ['boissons', 'Limonade menthe et citron', 'Mint and lemon lemonade', 'Faite maison, 33 cl.', 'Home-made, 33 cl.', 450, 'mojito', [], { vegetarian: true, vegan: true, gluten_free: true, upsell: true }],
    ['boissons', 'Cocktail du moment', 'Cocktail of the moment', 'Demandez la création du jour. L’abus d’alcool est dangereux pour la santé.', 'Ask for today’s creation. Please drink responsibly.', 950, 'cocktails', [], { takeaway: false, vegetarian: true }],
    ['boissons', 'Eau pétillante', 'Sparkling water', '50 cl.', '50 cl.', 350, null, [], { vegetarian: true, vegan: true, gluten_free: true }],
  ]
  const prod = {}; let pos = 0
  for (const [c, fr, en, dfr, den, price, img, all, flags, groups] of P) {
    const row = { category_id: cats[c], name_fr: fr, name_en: en, desc_fr: dfr, desc_en: den, price_cents: price, image_url: img ? `/photos/${img}.jpg` : null, allergens: all, demo: true, ...flags, position: pos++ }
    const [p] = await sql`insert into products ${sql(row)} returning id, price_cents`; prod[fr] = p
    let g = 0
    for (const [gfr, gen, min, max, opts] of groups || []) {
      const [gr] = await sql`insert into option_groups (product_id, name_fr, name_en, min, max, position) values (${p.id}, ${gfr}, ${gen}, ${min}, ${max}, ${g++}) returning id`
      let o = 0
      for (const [ofr, oen, pc] of opts) await sql`insert into options (group_id, name_fr, name_en, price_cents, position) values (${gr.id}, ${ofr}, ${oen}, ${pc}, ${o++})`
    }
  }

  // ---- Plan de salle de DÉMONSTRATION (à redessiner par le responsable) ----
  const [indoor] = await sql`insert into areas (name, kind, position) values ('Salle', 'indoor', 0) returning id`
  const [terrace] = await sql`insert into areas (name, kind, position) values ('Terrasse', 'terrace', 1) returning id`
  const T = [[indoor, '1', 2, 40, 40], [indoor, '2', 2, 160, 40], [indoor, '3', 2, 280, 40], [indoor, '4', 4, 420, 40, 110], [indoor, '5', 4, 580, 40, 110], [indoor, '6', 4, 40, 190, 110], [indoor, '7', 4, 200, 190, 110], [indoor, '8', 6, 370, 190, 150], [indoor, '9', 2, 580, 200, 80, 'round'], [indoor, '10', 2, 40, 340], [indoor, '11', 2, 160, 340], [indoor, '12', 8, 300, 340, 210],
    [terrace, 'T1', 2, 40, 40, 80, 'round'], [terrace, 'T2', 2, 170, 40, 80, 'round'], [terrace, 'T3', 2, 300, 40, 80, 'round'], [terrace, 'T4', 4, 40, 180, 110], [terrace, 'T5', 4, 200, 180, 110]]
  for (const [a, n, s, x, y, w = 80, shape = 'square'] of T) await sql`insert into dining_tables (area_id, number, seats, x, y, w, h, shape) values (${a.id}, ${n}, ${s}, ${x}, ${y}, ${w}, 80, ${shape})`

  await sql`insert into promos (code, label, kind, value, min_cents) values ('DEMO10', 'Démonstration : 10 % dès 20 €', 'percent', 10, 2000)`
  await sql`insert into offers (title_fr, title_en, body_fr, body_en, active) values ('Soirée à thème (exemple)', 'Themed evening (example)', 'Annoncez ici un menu événementiel ou une offre spéciale.', 'Announce an event menu or special offer here.', false)`

  // ---- Historique de DÉMONSTRATION : commandes et réservations fictives sur 8 semaines ----
  const names = ['Démo Alix', 'Démo Camille', 'Démo Morgan', 'Démo Sacha', 'Démo Noa', 'Démo Charlie', 'Démo Lou', 'Démo Maé']
  const sellable = P.filter(p => p[8].takeaway !== false && !p[8].is_menu)
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  for (let d = 56; d >= 1; d--) {
    const [{ day, dow }] = await sql`select (current_date - ${d}::int)::text as day, extract(dow from current_date - ${d}::int)::int as dow`
    if (dow === 2) continue
    const services = dow === 1 ? [12] : [12, 19]
    for (const h of services) {
      const nb = Math.round(1 + rnd() * (dow === 6 || dow === 5 || dow === 0 ? 5 : 3))
      for (let k = 0; k < nb; k++) {
        const time = `${h}:${['15', '30', '45'][Math.floor(rnd() * 3)]}`, items = [], prep = Math.round(11 + rnd() * 12), cancelled = rnd() < .05
        for (let q = 0; q < 1 + Math.floor(rnd() * 3); q++) items.push([sellable[Math.floor(rnd() * rnd() * sellable.length)], 1 + Math.floor(rnd() * 2)])
        const total = items.reduce((s, [p, q]) => s + p[5] * q, 0)
        const [o] = await sql`insert into orders (token, status, name, slot_at, subtotal_cents, total_cents, payment_method, payment_status, idempotency_key, demo, created_at, received_at, accepted_at, preparing_at, ready_at, collected_at, cancelled_at)
          select ${tok()}, ${cancelled ? 'cancelled' : 'collected'}, ${names[Math.floor(rnd() * 8)]}, s, ${total}, ${total}, 'onsite', ${cancelled ? 'unpaid' : 'paid'}, ${tok()}, true, s - interval '50 min', s - interval '50 min', s - interval '48 min',
          s - make_interval(mins => ${prep}), ${cancelled ? null : sql`s`}, ${cancelled ? null : sql`s + interval '4 min'`}, ${cancelled ? sql`s - interval '40 min'` : null}
          from (select ((${day} || ' ' || ${time})::timestamp at time zone 'Europe/Paris') s) x returning id`
        for (const [p, q] of items) await sql`insert into order_items (order_id, product_id, name, qty, unit_cents) values (${o.id}, ${prod[p[1]].id}, ${p[1]}, ${q}, ${p[5]})`
      }
      const nr = Math.round(3 + rnd() * (dow === 6 || dow === 5 || dow === 0 ? 8 : 5))
      for (let k = 0; k < nr; k++) {
        const x = rnd(), st = x < .06 ? 'cancelled' : x < .1 ? 'no_show' : 'done', time = `${h}:${['00', '15', '30', '45'][Math.floor(rnd() * 4)]}`
        await sql`insert into reservations (ref, token, starts_at, ends_at, party, name, status, source, demo, created_at, cancelled_at, reminder_sent_at, review_sent_at)
          select ${'D' + randomBytes(4).toString('hex').toUpperCase()}, ${tok()}, s, s + interval '105 min', ${1 + Math.ceil(rnd() * 5)}, ${names[Math.floor(rnd() * 8)]}, ${st}, ${rnd() < .7 ? 'web' : 'phone'}, true, s - interval '1 day', ${st === 'cancelled' ? sql`s - interval '3 hours'` : null}, now(), now()
          from (select ((${day} || ' ' || ${time})::timestamp at time zone 'Europe/Paris') s) x`
      }
    }
  }

  // ---- Réservations de DÉMONSTRATION à venir, déjà placées, pour montrer l'écran salle ----
  const tables = Object.fromEntries((await sql`select id, number from dining_tables`).map(t => [t.number, t.id]))
  const plan = [['2', 2, '00', 0], ['4', 4, '15', 0], ['8', 6, '30', 0], ['6', 3, '45', 15], ['10', 2, '30', 30], ['T4', 4, '15', 45]]
  for (let d = 0; d <= 30; d++) {
    const [{ day, dow }] = await sql`select (current_date + ${d}::int)::text as day, extract(dow from current_date + ${d}::int)::int as dow`
    if (dow === 2) continue
    for (const h of dow === 1 ? [12] : [12, 19]) for (const [i, [t, party, m]] of plan.entries()) {
      if (rnd() < .35) continue
      const extra = i === 1 ? { a: 'Arachides', c: 1 } : i === 2 ? { n: 'Anniversaire, gâteau apporté par la famille' } : {}
      const [x] = await sql`insert into reservations (ref, token, starts_at, ends_at, party, name, allergies, notes, high_chairs, status, source, demo, reminder_sent_at, review_sent_at)
        select ${'D' + randomBytes(4).toString('hex').toUpperCase()}, ${tok()}, s, s + interval '105 min', ${party}, ${names[(i + d) % 8]}, ${extra.a ?? ''}, ${extra.n ?? ''}, ${extra.c ?? 0}, 'confirmed', ${i % 3 ? 'web' : 'phone'}, true, now(), now()
        from (select ((${day} || ' ' || ${`${h}:${m}`})::timestamp at time zone 'Europe/Paris') s) q returning id, starts_at, ends_at`
      await sql`insert into reservation_tables (reservation_id, table_id, period) values (${x.id}, ${tables[t]}, tstzrange(${x.starts_at}, ${x.ends_at}))`
    }
  }
}
