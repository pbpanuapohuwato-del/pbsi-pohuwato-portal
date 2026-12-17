import { requireRoles } from '@/utils/auth'
import ClubPortalClient from '@/components/ClubPortalClient'

export const dynamic = 'force-dynamic'

export default async function ClubPortalPage() {
  const session = await requireRoles(['club_admin', 'super_admin'])
  return (
    <ClubPortalClient
      userId={session.userId}
      role={session.role}
      userClubId={session.profile.club_id}
    />
  )
}
