import { requireSession } from '@/utils/auth'
import TransferPortalClient from '@/components/TransferPortalClient'

export const dynamic = 'force-dynamic'

export default async function TransferPortalPage() {
  const session = await requireSession()
  return (
    <TransferPortalClient
      userId={session.userId}
      role={session.role}
      userClubId={session.profile.club_id}
    />
  )
}
