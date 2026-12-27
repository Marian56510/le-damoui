import { guard } from '@/lib/guard'
import { Kitchen } from '@/pro/kitchen'
export const metadata = { title: 'Cuisine', manifest: '/cuisine.webmanifest' }
export default async function Page() { return <Kitchen me={await guard('/cuisine', ['admin', 'manager', 'kitchen'])} /> }
