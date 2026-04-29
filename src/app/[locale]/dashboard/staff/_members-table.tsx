import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { RemoveButton } from './_remove-button'

interface Member {
  member_id: string
  user_id: string
  email: string
  role: string
  joined_at: string
}

interface Invite {
  id: string
  email: string
  role: string
  expires_at: string
  created_at: string
}

interface Props {
  members: Member[]
  invites: Invite[]
}

export function MembersTable({ members, invites }: Props) {
  const empty = !members.length && !invites.length

  return (
    <Card className="overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-bg">
            <th className="px-4 py-3 text-start font-medium text-fg-muted">Email</th>
            <th className="px-4 py-3 text-start font-medium text-fg-muted">Role</th>
            <th className="px-4 py-3 text-start font-medium text-fg-muted">Status</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.member_id} className="border-b border-border last:border-0">
              <td className="px-4 py-3 font-medium text-fg">{m.email}</td>
              <td className="px-4 py-3 text-fg-muted capitalize">{m.role}</td>
              <td className="px-4 py-3"><Badge variant="success">Active</Badge></td>
              <td className="px-4 py-3 text-end">
                {m.role !== 'owner' && <RemoveButton kind="member" id={m.member_id} />}
              </td>
            </tr>
          ))}
          {invites.map((i) => (
            <tr key={i.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3 font-medium text-fg">{i.email}</td>
              <td className="px-4 py-3 text-fg-muted capitalize">{i.role}</td>
              <td className="px-4 py-3"><Badge variant="info">Pending</Badge></td>
              <td className="px-4 py-3 text-end"><RemoveButton kind="invite" id={i.id} /></td>
            </tr>
          ))}
          {empty && (
            <tr>
              <td colSpan={4} className="px-4 py-8 text-center text-fg-muted">
                No staff yet. Click &quot;Invite&quot; to add your first kitchen or waiter member.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </Card>
  )
}
