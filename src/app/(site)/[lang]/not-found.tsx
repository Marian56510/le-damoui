import Link from 'next/link'
import { View } from '@/components/room'
export default function NF() { return <div className="relative isolate grid min-h-svh place-items-center bg-walnut pt-[72px] text-linen"><div className="absolute inset-0 -z-10 brightness-50"><View place="soir" /></div><div className="wrap text-center"><h1 className="text-[clamp(42px,7vw,92px)]">Cette table n’existe pas</h1><p className="mt-5 text-linen/85">La page a été déplacée ou supprimée.</p><Link href="/" className="btn btn-red mt-8">Revenir à l’accueil</Link></div></div> }
