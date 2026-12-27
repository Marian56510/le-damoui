import { PageHead } from './page-head'
export function Legal({ title, blocks, note }: { title: string; note?: string; blocks: [string, string[]][] }) {
  return <div className="lime pt-[130px] pb-32"><div className="wrap"><PageHead title={title} />{note && <p className="mt-8 max-w-[68ch] rounded-2xl bg-paper p-5">{note}</p>}<div className="mt-10 max-w-[68ch] space-y-10">{blocks.map(([h, ps]) => <section key={h}><h2 className="text-[27px]">{h}</h2>{ps.map((p, i) => <p key={i} className="mt-3 text-ink-soft">{p}</p>)}</section>)}</div></div></div>
}
