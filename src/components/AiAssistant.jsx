import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MdMic, MdSend, MdClose, MdAutoAwesome, MdCheckCircle, MdVolumeUp, MdVolumeOff } from 'react-icons/md'
import { supabase } from '../lib/supabase'
import { todayDhaka } from '../lib/date'
import { selectDateKistiMembers } from '../lib/kisti'
import { formatMoney } from '../lib/memberFormat'
import { parseCommand, enToBnDigits, EXAMPLE_COMMANDS } from '../lib/aiAssistant'

/**
 * AI সহকারী — FAB + bottom-sheet chat।
 * ভয়েস: Web Speech API (bn-BD; Chrome/Android, সাধারণত internet লাগে)।
 * লেখা কমান্ড ও parser offline-এও চলে; data বদলাতে internet লাগবে।
 * পরিশোধের মতো data বদল confirm card ছাড়া কখনো হয় না।
 * সব padding/margin inline (global CSS reset Tailwind spacing মেরে দেয়)।
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const CACHE_KEY = 'ai-assistant-members-cache-v1'

const bn = (v) => enToBnDigits(v)
const kistiAmount = (m) => Math.round((Number(m.loan_amount) || 0) * 0.1)

const loadCache = () => {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

const AiAssistant = () => {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { from: 'ai', text: 'আসসালামু আলাইকুম! আমি আপনার AI সহকারী। বাংলায় বলুন বা লিখুন — যেমন: "৩০ নাম্বার VO কোডে ১৪ নাম্বার সদস্য আজকে কিস্তি দিয়েছে"।' },
  ])
  const [input, setInput] = useState('')
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [voiceReply, setVoiceReply] = useState(false)
  const [pendingPaid, setPendingPaid] = useState(null)
  const [download, setDownload] = useState(null) // {stage, pct}
  const abortRef = useRef(null)
  const listenRef = useRef(null)
  const membersRef = useRef(null)
  const recognitionRef = useRef(null)
  const scrollRef = useRef(null)

  const speechSupported = typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, open, pendingPaid])

  const speak = useCallback((text) => {
    if (!voiceReply || !window.speechSynthesis) return
    try {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text.replace(/[✅❌⚠]/g, ''))
      u.lang = 'bn-BD'
      window.speechSynthesis.speak(u)
    } catch { /* TTS না থাকলে নীরব */ }
  }, [voiceReply])

  const say = useCallback((text) => {
    setMessages((prev) => [...prev, { from: 'ai', text }])
    speak(text)
  }, [speak])

  const fetchMembers = useCallback(async (force = false) => {
    if (membersRef.current && !force) return membersRef.current
    try {
      const { data, error } = await supabase
        .from('members')
        .select('id, full_name, member_number, vo_number, loan_amount, extra_amount, is_due, is_late_payer, is_confirmed, loan_payment_date, expected_payment_date, loan_cleared_date, last_paid_date, village, phone_number')
      if (error) throw error
      membersRef.current = data || []
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), members: membersRef.current })) } catch { /* ignore */ }
      return membersRef.current
    } catch {
      const cached = loadCache()
      if (cached?.members) {
        membersRef.current = cached.members
        return cached.members
      }
      return null
    }
  }, [])

  useEffect(() => { if (open) fetchMembers() }, [open, fetchMembers])

  const findMember = (members, voNumber, memberNumber) =>
    members.find((m) => Number(m.vo_number) === voNumber && Number(m.member_number) === memberNumber)

  const memberLine = (m) =>
    `${m.full_name} (VO-${bn(String(m.vo_number).padStart(2, '0'))}, সদস্য #${bn(m.member_number ?? '—')})`

  const handleCommand = useCallback(async (raw) => {
    const text = String(raw || '').trim()
    if (!text || busy) return
    setMessages((prev) => [...prev, { from: 'user', text }])
    setInput('')
    const cmd = parseCommand(text)

    if (cmd.intent === 'greeting') { say('ওয়ালাইকুম আসসালাম! বলুন, কী করতে হবে?'); return }
    if (cmd.intent === 'help') {
      say('আমি এসব পারি:\n• কিস্তি পরিশোধ: "৩০ নাম্বার VO কোডে ১৪ নাম্বার সদস্য কিস্তি দিয়েছে"\n• "আজ কার কার কিস্তি আছে?"\n• "সবচেয়ে বেশি বকেয়া কার?"\n• "মোট পাওনা কত?"\n• "বকেয়া রিপোর্ট খোলো"')
      return
    }
    if (cmd.intent === 'navigate') {
      say(`ঠিক আছে, ${cmd.label} পেজে নিয়ে যাচ্ছি।`)
      setOpen(false)
      navigate(cmd.route)
      return
    }

    setBusy(true)
    try {
      const members = await fetchMembers()
      if (!members) {
        say('দুঃখিত, data পাওয়া যাচ্ছে না। Internet চালু করে একবার app খুললে data সেভ হয়ে থাকবে, তারপর offline-এও প্রশ্নের উত্তর দিতে পারবো।')
        return
      }

      if (cmd.intent === 'mark_paid') {
        if (cmd.voNumber === null || cmd.memberNumber === null) {
          say('কোন VO কোডের কোন নাম্বার সদস্য, সেটা বুঝতে পারিনি। এভাবে বলুন: "৩০ নাম্বার VO কোডে ১৪ নাম্বার সদস্য কিস্তি দিয়েছে"।')
          return
        }
        const member = findMember(members, cmd.voNumber, cmd.memberNumber)
        if (!member) {
          say(`VO-${bn(cmd.voNumber)}-এ ${bn(cmd.memberNumber)} নাম্বার সদস্য পাওয়া যায়নি। নম্বর দুটো আবার দেখে বলুন।`)
          return
        }
        if (member.loan_cleared_date) {
          say(`${memberLine(member)}-এর ঋণ ইতিমধ্যে সম্পূর্ণ পরিশোধিত।`)
          return
        }
        if (member.last_paid_date === todayDhaka()) {
          say(`${memberLine(member)} আজ ইতিমধ্যে পরিশোধ হিসেবে চিহ্নিত আছে।`)
          return
        }
        setPendingPaid(member)
        say(`নিশ্চিত করুন — ${memberLine(member)}, কিস্তি ${formatMoney(kistiAmount(member))}। পরিশোধ হিসেবে চিহ্নিত করবো?`)
        return
      }

      if (cmd.intent === 'kisti_query') {
        let list = selectDateKistiMembers(members, cmd.offsetDays)
        if (cmd.voNumber !== null) list = list.filter((m) => Number(m.vo_number) === cmd.voNumber)
        const label = cmd.offsetDays === 0 ? 'আজ' : cmd.offsetDays === 1 ? 'আগামীকাল' : '৭ দিন পর'
        const total = list.reduce((s, m) => s + kistiAmount(m), 0)
        if (!list.length) { say(`${label} কারো কিস্তি নেই।`); return }
        const names = list.slice(0, 10).map((m) => `• ${memberLine(m)} — ${formatMoney(kistiAmount(m))}`).join('\n')
        say(`${label} ${bn(list.length)} জনের কিস্তি, মোট ${formatMoney(total)}:\n${names}${list.length > 10 ? `\n…আরও ${bn(list.length - 10)} জন` : ''}`)
        return
      }

      if (cmd.intent === 'due_top') {
        const due = members.filter((m) => m.is_due && !m.loan_cleared_date)
          .sort((a, b) => (Number(b.extra_amount) || 0) - (Number(a.extra_amount) || 0))
        if (!due.length) { say('বর্তমানে বকেয়া সদস্য নেই।'); return }
        const top = due.slice(0, 5).map((m) => `• ${memberLine(m)} — অতিরিক্ত ${formatMoney(m.extra_amount)}`).join('\n')
        say(`বকেয়া আছে ${bn(due.length)} জনের। সবচেয়ে বেশি:\n${top}`)
        return
      }

      if (cmd.intent === 'total_receivable') {
        const total = members.reduce((s, m) => s + (Number(m.extra_amount) || 0), 0)
        const dueCount = members.filter((m) => m.is_due && !m.loan_cleared_date).length
        say(`মোট পাওনা (অতিরিক্ত) ${formatMoney(total)}। বকেয়া সদস্য ${bn(dueCount)} জন।`)
        return
      }

      if (cmd.intent === 'late_count') {
        const late = members.filter((m) => m.is_late_payer)
        say(late.length ? `লেটকারী ${bn(late.length)} জন:\n${late.slice(0, 10).map((m) => `• ${memberLine(m)}`).join('\n')}` : 'লেটকারী কেউ নেই।')
        return
      }

      if (cmd.intent === 'due_count') {
        const due = members.filter((m) => m.is_due && !m.loan_cleared_date)
        say(due.length ? `বকেয়া সদস্য ${bn(due.length)} জন। বিস্তারিত দেখতে বলুন "বকেয়া রিপোর্ট খোলো"।` : 'বকেয়া সদস্য নেই।')
        return
      }

      if (cmd.intent === 'vo_info') {
        const list = members.filter((m) => Number(m.vo_number) === cmd.voNumber)
        if (!list.length) { say(`VO-${bn(cmd.voNumber)}-এ কোনো সদস্য পাওয়া যায়নি।`); return }
        const due = list.filter((m) => m.is_due && !m.loan_cleared_date).length
        say(`VO-${bn(cmd.voNumber)}-এ সদস্য ${bn(list.length)} জন, বকেয়া ${bn(due)} জন।`)
        return
      }

      if (cmd.intent === 'member_info' || cmd.intent === 'member_search') {
        const member = cmd.intent === 'member_info'
          ? findMember(members, cmd.voNumber, cmd.memberNumber)
          : members.find((m) => cmd.query && m.full_name && m.full_name.includes(cmd.query))
        if (!member) { say('এই সদস্যকে পাওয়া যায়নি। VO কোড ও সদস্য নাম্বার দিয়ে বলুন।'); return }
        say(`${memberLine(member)}\nঋণ ${formatMoney(member.loan_amount)}, মাসিক কিস্তি ${formatMoney(kistiAmount(member))}\nকিস্তির তারিখ: ${member.loan_payment_date || '—'}${member.is_due ? '\n⚠️ বকেয়া আছে' : ''}${member.village ? `\nঠিকানা: ${member.village}` : ''}`)
        return
      }

      say('দুঃখিত, এটা বুঝতে পারিনি। এভাবে বলতে পারেন:\n• "৩০ নাম্বার VO কোডে ১৪ নাম্বার সদস্য কিস্তি দিয়েছে"\n• "আজ কার কার কিস্তি আছে?"\n• "মোট পাওনা কত?"')
    } finally {
      setBusy(false)
    }
  }, [busy, fetchMembers, navigate, say])

  const confirmPaid = async () => {
    const member = pendingPaid
    if (!member || busy) return
    setBusy(true)
    try {
      // MemberCard-এর পরিশোধ বাটনের হুবহু একই update
      const { error } = await supabase
        .from('members')
        .update({
          loan_payment_date: null,
          expected_payment_date: null,
          is_due: false,
          is_called: false,
          last_paid_date: todayDhaka(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', member.id)
      if (error) throw error
      setPendingPaid(null)
      await fetchMembers(true)
      say(`✅ হয়ে গেছে! ${memberLine(member)}-এর কিস্তি ${formatMoney(kistiAmount(member))} আজ পরিশোধ হিসেবে চিহ্নিত করা হয়েছে।`)
    } catch {
      say('❌ পরিশোধ চিহ্নিত করা যায়নি। Internet আছে কিনা দেখে আবার চেষ্টা করুন।')
    } finally {
      setBusy(false)
    }
  }

  const startWebSpeech = () => {
    if (!speechSupported) {
      say('এই browser-এ ভয়েস সুবিধা নেই। Chrome browser-এ খুললে বাংলায় বলে কাজ করাতে পারবেন। আপাতত লিখে বলুন।')
      return
    }
    try {
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
      const rec = new Recognition()
      rec.lang = 'bn-BD'
      rec.interimResults = true
      rec.maxAlternatives = 1
      recognitionRef.current = rec
      rec.onresult = (event) => {
        const transcript = Array.from(event.results).map((r) => r[0].transcript).join('')
        setInput(transcript)
        if (event.results[event.results.length - 1].isFinal) {
          setListening(false)
          handleCommand(transcript)
        }
      }
      rec.onerror = () => { setListening(false); say('ভয়েস শোনা যায়নি। লিখে বলুন।') }
      rec.onend = () => setListening(false)
      setListening(true)
      rec.start()
    } catch {
      setListening(false)
      say('ভয়েস শুরু করা যায়নি। লিখে বলুন।')
    }
  }

  // Primary: TinyASR বাংলা মডেল (একবার নামলে offline)। ব্যর্থ হলে Web Speech, তারপর লেখা।
  const startListening = async () => {
    if (listening && listenRef.current) {
      const finalText = await listenRef.current.stop()
      listenRef.current = null
      setListening(false)
      if (finalText) handleCommand(finalText)
      else say('কিছু শোনা যায়নি। আবার মাইকে চাপ দিয়ে বলুন।')
      return
    }
    try {
      const { loadTinyAsr, listenBengali, isModelCached } = await import('../lib/tinyasrVoice')
      const cached = await isModelCached()
      if (!cached) {
        say('বাংলা ভয়েস মডেল নামছে… প্রায় ৩৪ MB, একবারই লাগবে। নামা শেষ হলে ভয়েস offline-এও চলবে।')
      }
      const controller = new AbortController()
      abortRef.current = controller
      const engine = await loadTinyAsr({
        signal: controller.signal,
        onProgress: ({ stage, received, total }) => {
          setDownload({ stage, pct: total ? Math.round((received / total) * 100) : null })
        },
      })
      setDownload(null)
      abortRef.current = null
      setListening(true)
      setInput('')
      listenRef.current = await listenBengali(engine, { onPartial: (t) => setInput(t) })
      say('শুনছি… বলা শেষ হলে আবার মাইকে চাপ দিন।')
    } catch (e) {
      setDownload(null)
      setListening(false)
      listenRef.current = null
      if (e?.name === 'AbortError') { say('মডেল নামানো বাতিল করা হয়েছে।'); return }
      say('অফলাইন ভয়েস মডেল চালু করা যায়নি (প্রথমবার internet লাগবে)। অন্য ভয়েস দিয়ে চেষ্টা করছি…')
      startWebSpeech()
    }
  }

  return (
    <>
      {/* FAB */}
      <button
        type="button"
        aria-label="AI সহকারী খুলুন"
        onClick={() => setOpen(true)}
        style={{
          position: 'fixed', right: 16, bottom: 'calc(20px + env(safe-area-inset-bottom))', zIndex: 90,
          width: 60, height: 60, borderRadius: '50%', border: '1px solid rgba(217,192,122,0.55)',
          background: 'linear-gradient(145deg,#0d1f3c,#0a3d2e)', color: '#fff', cursor: 'pointer',
          display: open ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 14px 34px rgba(10,22,40,0.45)', WebkitTapHighlightColor: 'transparent',
        }}
      >
        <MdAutoAwesome style={{ fontSize: 28, color: '#6ee7b7' }} />
        <span style={{ position: 'absolute', bottom: 7, fontSize: 8.5, fontWeight: 800, letterSpacing: 0.5, color: '#f5d08a', fontFamily: FONT }}>AI</span>
      </button>

      {open && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(8,20,38,0.45)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={() => setOpen(false)}>
          <div
            role="dialog" aria-label="AI সহকারী"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: 560, height: 'min(82dvh, 640px)', background: '#f4f7fa',
              borderRadius: '22px 22px 0 0', display: 'flex', flexDirection: 'column', overflow: 'hidden',
              boxShadow: '0 -18px 50px rgba(8,20,38,0.4)', boxSizing: 'border-box',
            }}
          >
            {/* Header */}
            <div style={{ background: 'linear-gradient(120deg,#0a1628,#0d2b45)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 11, boxSizing: 'border-box' }}>
              <div style={{ width: 42, height: 42, borderRadius: 13, background: 'linear-gradient(145deg,#10b981,#047857)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MdAutoAwesome style={{ fontSize: 23, color: '#fff' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: '#fff', fontWeight: 800, fontSize: 16, fontFamily: FONT, lineHeight: 1.35 }}>AI সহকারী</div>
                <div style={{ color: '#a7c4bb', fontSize: 11.5, fontFamily: FONT, lineHeight: 1.4 }}>বাংলায় বলুন, কাজ হয়ে যাবে</div>
              </div>
              <button type="button" aria-label={voiceReply ? 'ভয়েস উত্তর বন্ধ করুন' : 'ভয়েস উত্তর চালু করুন'} onClick={() => setVoiceReply(!voiceReply)}
                style={{ width: 38, height: 38, borderRadius: 11, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.07)', color: '#e2e8f0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {voiceReply ? <MdVolumeUp style={{ fontSize: 19 }} /> : <MdVolumeOff style={{ fontSize: 19 }} />}
              </button>
              <button type="button" aria-label="বন্ধ করুন" onClick={() => setOpen(false)}
                style={{ width: 38, height: 38, borderRadius: 11, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.07)', color: '#e2e8f0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <MdClose style={{ fontSize: 20 }} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 8px', boxSizing: 'border-box' }}>
              {messages.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: m.from === 'user' ? 'flex-end' : 'flex-start', marginBottom: 9 }}>
                  <div style={{
                    maxWidth: '86%', padding: '10px 13px', borderRadius: m.from === 'user' ? '16px 16px 5px 16px' : '16px 16px 16px 5px',
                    background: m.from === 'user' ? 'linear-gradient(135deg,#10b981,#059669)' : '#fff',
                    color: m.from === 'user' ? '#fff' : '#1e293b',
                    border: m.from === 'user' ? 'none' : '1px solid #e5edf4',
                    fontSize: 14, fontFamily: FONT, lineHeight: 1.65, whiteSpace: 'pre-line', boxSizing: 'border-box',
                    boxShadow: '0 3px 12px rgba(13,31,60,0.07)',
                  }}>{m.text}</div>
                </div>
              ))}

              {pendingPaid && (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 16, padding: '13px 14px', marginBottom: 10, boxSizing: 'border-box' }}>
                  <div style={{ fontFamily: FONT, fontSize: 14, color: '#92400e', fontWeight: 700, lineHeight: 1.6, marginBottom: 10 }}>
                    <MdCheckCircle style={{ verticalAlign: 'middle', marginRight: 5, color: EMERALD }} />
                    {pendingPaid.full_name} — VO-{bn(String(pendingPaid.vo_number).padStart(2, '0'))}, সদস্য #{bn(pendingPaid.member_number ?? '—')}, কিস্তি {formatMoney(kistiAmount(pendingPaid))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" disabled={busy} onClick={() => { setPendingPaid(null); say('ঠিক আছে, বাতিল করা হয়েছে।') }}
                      style={{ flex: 1, minHeight: 44, borderRadius: 12, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 700, fontSize: 14, fontFamily: FONT, cursor: 'pointer' }}>না, বাতিল</button>
                    <button type="button" disabled={busy} onClick={confirmPaid}
                      style={{ flex: 1.4, minHeight: 44, borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', fontWeight: 800, fontSize: 14, fontFamily: FONT, cursor: 'pointer', boxShadow: '0 6px 16px rgba(5,150,105,0.35)' }}>
                      {busy ? 'হচ্ছে…' : 'হ্যাঁ, পরিশোধ করুন'}
                    </button>
                  </div>
                </div>
              )}

              {download && (
                <div style={{ background: '#fff', border: '1px solid #c9e7db', borderRadius: 16, padding: '13px 14px', marginBottom: 10, boxSizing: 'border-box' }}>
                  <div style={{ fontFamily: FONT, fontSize: 13.5, color: NAVY, fontWeight: 700, lineHeight: 1.6, marginBottom: 8 }}>
                    বাংলা ভয়েস মডেল নামছে… {download.pct !== null ? `${enToBnDigits(download.pct)}%` : ''} (একবারই লাগবে, তারপর offline)
                  </div>
                  <div style={{ height: 9, borderRadius: 99, background: '#e5edf4', overflow: 'hidden', marginBottom: 10 }}>
                    <div style={{ height: '100%', width: `${download.pct ?? 8}%`, background: 'linear-gradient(90deg,#10b981,#059669)', borderRadius: 99, transition: 'width 0.3s ease' }} />
                  </div>
                  <button type="button" onClick={() => abortRef.current?.abort()}
                    style={{ minHeight: 38, padding: '0 16px', borderRadius: 11, border: '1px solid #e2e8f0', background: '#fff', color: '#b91c1c', fontWeight: 700, fontSize: 13, fontFamily: FONT, cursor: 'pointer' }}>
                    বাতিল করুন
                  </button>
                </div>
              )}

              {/* Suggestion chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, padding: '4px 0 10px' }}>
                {EXAMPLE_COMMANDS.slice(1, 5).map((ex) => (
                  <button key={ex} type="button" onClick={() => handleCommand(ex)}
                    style={{ padding: '7px 12px', borderRadius: 999, border: '1px solid #c9e7db', background: '#ecfdf5', color: '#065f46', fontSize: 12.5, fontWeight: 600, fontFamily: FONT, cursor: 'pointer', lineHeight: 1.4 }}>
                    {ex}
                  </button>
                ))}
              </div>
            </div>

            {/* Input row */}
            <div style={{ padding: '10px 12px calc(12px + env(safe-area-inset-bottom))', background: '#fff', borderTop: '1px solid #e5edf4', display: 'flex', gap: 9, alignItems: 'center', boxSizing: 'border-box' }}>
              <button
                type="button"
                aria-label={listening ? 'শুনছি…' : 'ভয়েসে বলুন'}
                onClick={startListening}
                style={{
                  width: 52, height: 52, borderRadius: '50%', flexShrink: 0, border: 'none', cursor: 'pointer',
                  background: listening ? 'linear-gradient(145deg,#ef4444,#dc2626)' : 'linear-gradient(145deg,#0d1f3c,#0a3d2e)',
                  color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: listening ? '0 0 0 8px rgba(239,68,68,0.18)' : '0 8px 20px rgba(10,22,40,0.35)',
                  transition: 'all 0.2s ease', WebkitTapHighlightColor: 'transparent',
                }}
              >
                <MdMic style={{ fontSize: 26 }} />
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleCommand(input) }}
                placeholder={listening ? 'শুনছি, বলুন…' : 'বাংলায় লিখুন বা মাইকে বলুন…'}
                aria-label="AI সহকারীকে লিখুন"
                style={{
                  flex: 1, minWidth: 0, height: 52, borderRadius: 26, border: '1.5px solid #dbe7f0',
                  padding: '0 17px', fontSize: 15, fontFamily: FONT, color: NAVY, outline: 'none',
                  background: '#f8fafc', boxSizing: 'border-box',
                }}
              />
              <button
                type="button" aria-label="পাঠান" disabled={busy || !input.trim()}
                onClick={() => handleCommand(input)}
                style={{
                  width: 52, height: 52, borderRadius: '50%', flexShrink: 0, border: 'none',
                  cursor: input.trim() ? 'pointer' : 'default',
                  background: input.trim() ? 'linear-gradient(145deg,#10b981,#059669)' : '#e2e8f0',
                  color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <MdSend style={{ fontSize: 23 }} />
              </button>
            </div>
            {!speechSupported && (
              <div style={{ padding: '0 14px 10px', background: '#fff', fontSize: 11.5, color: '#94a3b8', fontFamily: FONT, textAlign: 'center' }}>
                এই browser-এ ভয়েস নেই — Chrome-এ খুললে বাংলায় বলে কাজ করাতে পারবেন।
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default AiAssistant
