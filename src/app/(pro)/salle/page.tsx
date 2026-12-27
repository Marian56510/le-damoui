import { guard } from '@/lib/guard'
import { Floor } from '@/pro/floor'
export const metadata = { title: 'Salle', manifest: '/salle.webmanifest' }
export default async function Page() { return <Floor me={await guard('/salle', ['admin', 'manager', 'server'])} /> }
