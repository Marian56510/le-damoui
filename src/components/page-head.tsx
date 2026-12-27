import { Ivy } from './ivy'
export function PageHead({ title, children, ivy = true }: { title: string; children?: React.ReactNode; ivy?: boolean }) {
  return <div className="relative">{ivy && <><Ivy seed={11} length={230} className="absolute -top-[72px] right-[3%] hidden w-[80px] md:block" /><Ivy seed={4} length={150} className="absolute -top-[72px] right-[12%] hidden w-[74px] md:block" /></>}<h1 className="max-w-[15ch] text-[clamp(42px,7vw,92px)]">{title}</h1>{children && <div className="mt-5 max-w-[58ch] text-[18px] text-ink-soft">{children}</div>}</div>
}
