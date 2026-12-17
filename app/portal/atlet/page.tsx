import { requireSession } from '@/utils/auth'
import AthletePortalClient from '@/components/AthletePortalClient'

export const dynamic = 'force-dynamic'

export default async function AthletePortalPage() {
  const session = await requireSession()
  return (
    <AthletePortalClient
      userId={session.userId}
      defaultFullName={session.profile.full_name}
    />
  )
}
