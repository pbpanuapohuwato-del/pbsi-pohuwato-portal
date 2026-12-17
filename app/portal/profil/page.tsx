import { requireSession, roleLabel } from '@/utils/auth'
import AccountProfileClient from '@/components/AccountProfileClient'

export const dynamic = 'force-dynamic'

export default async function AccountProfilePage() {
  const session = await requireSession()
  return (
    <AccountProfileClient
      userId={session.userId}
      email={session.email}
      roleText={roleLabel(session.role)}
      initialName={session.profile.full_name}
      initialPhone={session.profile.phone ?? ''}
      initialAvatar={session.profile.avatar_url ?? ''}
    />
  )
}
