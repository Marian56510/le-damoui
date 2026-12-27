import 'server-only'
import { sql, type Db } from './db'
import type { Category, Product } from './types'
export async function getMenu(opts: { all?: boolean } = {}, db: Db = sql): Promise<{ categories: Category[]; products: Product[] }> {
  const [categories, products] = await Promise.all([
    db<Category[]>`select id, name_fr, name_en, position, visible from categories ${opts.all ? db`` : db`where visible`} order by position, id`,
    db<Product[]>`select p.*, coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name_fr', g.name_fr, 'name_en', g.name_en, 'min', g.min, 'max', g.max, 'options',
        coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'name_fr', o.name_fr, 'name_en', o.name_en, 'price_cents', o.price_cents, 'available', o.available) order by o.position, o.id) from options o where o.group_id = g.id), '[]')) order by g.position, g.id)
      from option_groups g where g.product_id = p.id), '[]') as groups
      from products p join categories c on c.id = p.category_id where not p.archived ${opts.all ? db`` : db`and c.visible`} order by c.position, p.position, p.id`,
  ])
  return { categories: [...categories], products: products.map(p => ({ ...p })) }
}
