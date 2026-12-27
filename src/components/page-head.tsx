import type { ReactNode } from 'react'
import { Words } from './motion'
import { Ivy, View, type Place } from './room'

/** Pages intérieures : on entre par un endroit de la salle, puis le contenu est posé sur la table comme une carte. */
export function RoomPage({ title, intro, place = 'mur', children, bare = false }: { title?: string; intro?: ReactNode; place?: Place; children: ReactNode; bare?: boolean }) {
  return (
    <div className="relative isolate bg-walnut">
      <div aria-hidden className="absolute inset-0 -z-10"><div className="sticky top-0 h-svh overflow-hidden"><View place="table" /><div className="absolute inset-0 bg-walnut/45" /></div></div>
      <div className={`relative isolate overflow-hidden text-linen ${title ? 'pt-[150px] pb-32 md:pt-[210px] md:pb-44' : 'pt-[210px] pb-10 md:pt-[260px]'}`}>
        <div aria-hidden className="absolute inset-0 -z-10 [mask-image:linear-gradient(#000_62%,transparent)]">
          <div className="page-in absolute inset-0"><View place={place} eager className={place === 'terrasse' ? 'object-[50%_58%]' : place === 'banquette' ? 'object-bottom' : ''} /></div>
          <div className="absolute inset-0 bg-gradient-to-r from-walnut/85 via-walnut/45 to-walnut/5" /><div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-walnut/80 to-transparent" />
          {place !== 'terrasse' && place !== 'table' && <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="lamp-sway absolute -top-[14%] right-[-34%] w-[112%] max-md:opacity-80 md:right-[5%] md:w-[min(44vw,620px)]"><img src="/scene/suspension.webp" alt="" width={1400} height={1000} className="w-full" /></div>
            <Ivy className="-top-6 right-[-8%] hidden w-[46%] md:block" /></>}
          <div className="lights-page absolute inset-0 bg-walnut" />
        </div>
        {title && <div className="wrap"><h1 className="max-w-[10ch] text-[clamp(46px,8vw,116px)]"><Words text={title} /></h1>{intro && <div className="hero-in mt-5 max-w-[46ch] text-[18px] text-linen/90 md:text-[20px]" style={{ animationDelay: '.5s' }}>{intro}</div>}</div>}
      </div>
      <div className="relative mx-auto -mt-20 w-full max-w-[1240px] px-3 pb-40 md:-mt-24 md:px-10">
        {bare ? children : <div className="sheet px-5 py-9 md:px-14 md:py-14">{children}</div>}
      </div>
    </div>
  )
}
