import { requireRoles } from '@/utils/auth'
import MasterAthletesClient from '@/components/MasterAthletesClient'

export const dynamic = 'force-dynamic'

export default async function MasterAthletesPage({
  searchParams,
}: {
  searchParams: Promise<{ club?: string }>
}) {
  const [session, sp] = await Promise.all([requireRoles(['super_admin']), searchParams])
  const initialClubId = typeof sp.club === 'string' ? sp.club : 'all'
  return <MasterAthletesClient userId={session.userId} initialClubId={initialClubId} />
}
