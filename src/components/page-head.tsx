import { Words } from './motion'
/** En-tête des pages : le lierre de la salle descend du plafond, dans la lumière d'une lampe. */
export function PageHead({ title, children, ivy = true }: { title: string; children?: React.ReactNode; ivy?: boolean }) {
  return (
    <div className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {ivy && <img src="/scene/lierre.webp" alt="" width={1200} height={434} className="ivy-sway pointer-events-none absolute -top-[120px] right-[-40px] hidden w-[min(36vw,480px)] max-w-none [mask-image:linear-gradient(90deg,transparent,#000_22%)] md:block" />}
      <h1 className="relative max-w-[15ch] text-[clamp(44px,7vw,96px)]"><Words text={title} /></h1>
      {children && <div className="relative mt-5 max-w-[58ch] text-[18px] text-ink-soft">{children}</div>}
    </div>
  )
}
