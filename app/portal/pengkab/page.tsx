import { requireRoles } from '@/utils/auth'
import PengkabAdminClient from '@/components/PengkabAdminClient'

export const dynamic = 'force-dynamic'

export default async function PengkabAdminPage() {
  const session = await requireRoles(['super_admin'])
  return <PengkabAdminClient userId={session.userId} />
}
