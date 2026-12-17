import { requireSession, roleLabel } from '@/utils/auth'
import GroupChatClient from '@/components/GroupChatClient'

export const dynamic = 'force-dynamic'

export default async function GroupChatPage() {
  const session = await requireSession()
  return (
    <GroupChatClient
      userId={session.userId}
      userName={session.profile.full_name}
      userRole={session.role}
      userRoleText={roleLabel(session.role)}
      userClubName={session.profile.club_name}
      userAvatarUrl={session.profile.avatar_url}
    />
  )
}
