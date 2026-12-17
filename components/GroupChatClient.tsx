'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import type { AppRole, Tables } from '@/utils/database.types'

async function fetchRooms(supabase: ReturnType<typeof createClient>) {
  const { data } = await supabase
    .from('chat_rooms')
    .select('*')
    .eq('is_active', true)
    .order('room_type', { ascending: true })
    .order('name', { ascending: true })
  return data ?? []
}

async function fetchMessages(supabase: ReturnType<typeof createClient>, roomId: string) {
  const { data } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .limit(200)
  return data ?? []
}

const ROOM_ICON: Record<string, string> = {
  global: '🌐',
  officials: '🏛️',
  club: '🏢',
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function formatDay(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

export default function GroupChatClient({
  userId,
  userName,
  userRole,
  userRoleText,
  userClubName,
  userAvatarUrl,
}: {
  userId: string
  userName: string
  userRole: AppRole
  userRoleText: string
  userClubName: string | null
  userAvatarUrl: string | null
}) {
  const [rooms, setRooms] = useState<Tables<'chat_rooms'>[]>([])
  const [activeRoomId, setActiveRoomId] = useState<string>('')
  const [mobileShowChat, setMobileShowChat] = useState(false)
  const [roomSearch, setRoomSearch] = useState('')
  const [messages, setMessages] = useState<Tables<'chat_messages'>[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const supabase = createClient()

  // Muat daftar grup yang bisa diakses
  useEffect(() => {
    let active = true
    void fetchRooms(supabase).then((list) => {
      if (!active) return
      const sorted = [...list].sort((a, b) => {
        const order = { global: 0, officials: 1, club: 2 }
        const oa = order[a.room_type as keyof typeof order] ?? 3
        const ob = order[b.room_type as keyof typeof order] ?? 3
        if (oa !== ob) return oa - ob
        return a.name.localeCompare(b.name)
      })
      setRooms(sorted)
      if (sorted.length > 0) setActiveRoomId(sorted[0].id)
      setLoadingRooms(false)
    })
    return () => {
      active = false
    }
  }, [supabase])

  // Muat pesan + langganan Supabase Realtime untuk grup aktif
  useEffect(() => {
    if (!activeRoomId) return
    let active = true

    void Promise.resolve().then(async () => {
      if (!active) return
      setLoadingMsgs(true)
      const list = await fetchMessages(supabase, activeRoomId)
      if (!active) return
      setMessages(list)
      setLoadingMsgs(false)
    })

    const channel = supabase
      .channel(`chat-room-${activeRoomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${activeRoomId}`,
        },
        (payload) => {
          const incoming = payload.new as Tables<'chat_messages'>
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          )
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${activeRoomId}`,
        },
        (payload) => {
          const updated = payload.new as Tables<'chat_messages'>
          setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
        }
      )
      .subscribe()

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [supabase, activeRoomId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) ?? null,
    [rooms, activeRoomId]
  )

  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase()
    if (!q) return rooms
    return rooms.filter((r) => r.name.toLowerCase().includes(q))
  }, [rooms, roomSearch])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    const content = draft.trim()
    if (!content || !activeRoomId || sending) return
    setSending(true)
    setErrorMsg('')
    setDraft('')

    const { error } = await supabase.from('chat_messages').insert({
      room_id: activeRoomId,
      sender_id: userId,
      sender_name: userName,
      sender_role: userRoleText,
      sender_club_name: userClubName,
      sender_avatar_url: userAvatarUrl,
      content,
    })

    setSending(false)
    if (error) {
      setErrorMsg(`Gagal mengirim pesan: ${error.message}`)
      setDraft(content)
    }
  }

  const handleSoftDelete = async (msgId: string) => {
    const { error } = await supabase
      .from('chat_messages')
      .update({ is_deleted: true, content: 'Pesan ini telah dihapus.' })
      .eq('id', msgId)
    if (error) setErrorMsg(error.message)
  }

  if (loadingRooms) {
    return (
      <div className="max-w-6xl mx-auto p-6 text-sm text-slate-500">
        Memuat Ruang Ngobrol PBSI Pohuwato...
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-6">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-8.5rem)] md:h-[calc(100vh-4rem)] min-h-[520px]">
        {/* Panel Kiri: Daftar Grup */}
        <aside
          className={`${
            mobileShowChat ? 'hidden md:flex' : 'flex'
          } md:col-span-4 lg:col-span-4 flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 min-h-0`}
        >
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
            <h1 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span>💬</span>
              <span>Ruang Ngobrol PBSI</span>
            </h1>
            <input
              type="text"
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              placeholder="Cari grup obrolan..."
              className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800/70">
            {filteredRooms.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">Belum ada grup tersedia.</p>
            ) : (
              filteredRooms.map((room) => {
                const selected = room.id === activeRoomId
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      setActiveRoomId(room.id)
                      setMobileShowChat(true)
                    }}
                    className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition ${
                      selected
                        ? 'bg-[#0f2557]/10 dark:bg-blue-500/15 border-l-4 border-[#0f2557] dark:border-blue-400'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-[#0f2557] text-white flex items-center justify-center text-lg shrink-0">
                      {ROOM_ICON[room.room_type] ?? '💬'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {room.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                        {room.description || 'Grup komunitas PBSI Pohuwato'}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Panel Kanan: Jendela Chat Realtime */}
        <section
          className={`${
            mobileShowChat ? 'flex' : 'hidden md:flex'
          } md:col-span-8 lg:col-span-8 flex-col min-h-0 bg-[#efeae2] dark:bg-slate-950`}
        >
          {/* Header Grup Aktif */}
          <div className="px-4 py-3 bg-[#0f2557] text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileShowChat(false)}
                className="md:hidden rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold"
              >
                ← Grup
              </button>
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-base shrink-0">
                {activeRoom ? ROOM_ICON[activeRoom.room_type] ?? '💬' : '💬'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold truncate">
                  {activeRoom?.name || 'Pilih Grup'}
                </p>
                <p className="text-[11px] text-blue-200 truncate">
                  {activeRoom?.description || 'Obrolan real-time PBSI Pohuwato'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Realtime
            </span>
          </div>

          {errorMsg && (
            <div className="px-4 py-2 bg-red-600 text-white text-xs">{errorMsg}</div>
          )}

          {/* Area Bubble Pesan */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {loadingMsgs ? (
              <p className="text-center text-xs text-slate-500 py-8">Memuat pesan...</p>
            ) : messages.length === 0 ? (
              <div className="text-center py-12 space-y-1">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Belum ada pesan di grup ini
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mulai silaturahmi dengan mengirim pesan pertama Anda!
                </p>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isOwn = msg.sender_id === userId
                const prev = idx > 0 ? messages[idx - 1] : null
                const showDateBadge = !prev || formatDay(prev.created_at) !== formatDay(msg.created_at)
                const canDelete = !msg.is_deleted && (isOwn || userRole === 'super_admin')

                return (
                  <div key={msg.id} className="space-y-2">
                    {showDateBadge && (
                      <div className="flex justify-center my-2">
                        <span className="rounded-full bg-white/90 dark:bg-slate-800 px-3 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 shadow-sm">
                          {formatDay(msg.created_at)}
                        </span>
                      </div>
                    )}

                    <div className={`flex items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                      {!isOwn &&
                        (msg.sender_avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={msg.sender_avatar_url}
                            alt={msg.sender_name}
                            className="w-7 h-7 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-[#0f2557] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {msg.sender_name.charAt(0).toUpperCase()}
                          </div>
                        ))}

                      <div
                        className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 shadow-sm ${
                          isOwn
                            ? 'bg-[#d9fdd3] dark:bg-emerald-900/70 text-slate-900 dark:text-white rounded-br-sm'
                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        {!isOwn && (
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="text-xs font-extrabold text-[#0f2557] dark:text-blue-300">
                              {msg.sender_name}
                            </span>
                            <span className="rounded bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 dark:text-slate-300">
                              {msg.sender_role}
                              {msg.sender_club_name ? ` • ${msg.sender_club_name}` : ''}
                            </span>
                          </div>
                        )}

                        <p
                          className={`text-sm whitespace-pre-wrap break-words leading-relaxed ${
                            msg.is_deleted ? 'italic text-slate-400 text-xs' : ''
                          }`}
                        >
                          {msg.content}
                        </p>

                        <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleSoftDelete(msg.id)}
                              className="hover:text-red-600 transition"
                              title="Hapus pesan"
                            >
                              Hapus
                            </button>
                          )}
                          <span>{formatTime(msg.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Bar Kirim Pesan */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Ketik pesan ke ${activeRoom?.name || 'grup'}...`}
              maxLength={2000}
              className="flex-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending || !activeRoomId}
              className="rounded-full bg-[#0f2557] hover:bg-blue-900 text-white px-5 py-2.5 text-xs sm:text-sm font-bold transition disabled:opacity-40 shrink-0"
            >
              {sending ? '...' : 'Kirim ➤'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
