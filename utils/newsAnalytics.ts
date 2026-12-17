import { createClient } from '@/utils/supabase/client'

export type NewsEventType = 'open' | 'read' | 'share'
export type NewsChannel =
  | 'web'
  | 'modal'
  | 'whatsapp'
  | 'instagram'
  | 'facebook'
  | 'telegram'
  | 'x'
  | 'copy_link'
  | 'native_share'

const VISITOR_STORAGE_KEY = 'pbsi_pohuwato_visitor_id'

export function getAnonymousVisitorId(): string {
  if (typeof window === 'undefined') return ''
  try {
    let id = localStorage.getItem(VISITOR_STORAGE_KEY)
    if (!id) {
      id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `v_${Math.random().toString(36).slice(2)}_${Date.now()}`
      localStorage.setItem(VISITOR_STORAGE_KEY, id)
    }
    return id
  } catch {
    return ''
  }
}

export async function trackNewsEvent(
  announcementId: string,
  eventType: NewsEventType,
  channel?: NewsChannel
): Promise<void> {
  if (!announcementId) return
  try {
    const supabase = createClient()
    const visitorId = getAnonymousVisitorId()
    await supabase.rpc('track_announcement_event', {
      p_announcement_id: announcementId,
      p_event_type: eventType,
      p_channel: channel ?? undefined,
      p_visitor_id: visitorId || undefined,
    })
  } catch {
    // Jangan ganggu pengalaman membaca jika pelacakan gagal
  }
}
