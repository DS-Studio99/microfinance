import React, { useState, useRef, useEffect } from 'react'
import {
  MdSettings, MdEditDocument, MdSecurity, MdDelete, MdCloudDownload,
  MdCloudUpload, MdWarning, MdHistory, MdRestore, MdRefresh,
  MdAdminPanelSettings, MdPerson, MdBackup, MdCheckCircle,
} from 'react-icons/md'
import { getCloudBackups, fetchCloudBackupData, restoreDataToDB, generateBackupData, uploadBackupToCloud, describeRestoreResult } from '../lib/backupService'
import { todayDhaka, dhakaTimeString, DHAKA_TIME_ZONE } from '../lib/date'
import { useAuthStore, selectIsAdmin, updateOwnToggles } from '../store/authStore'
import BrandEmblem from '../components/BrandEmblem'
import toast from 'react-hot-toast'

/**
 * Settings — professional redesign matching the navy/emerald identity of
 * splash/login/sidebar. Visual layer only: every handler, confirm dialog,
 * toast, admin gate and file-input behavior is unchanged.
 *
 * Spacing is inline style throughout: the unlayered global reset in
 * index.css (`* { margin:0; padding:0 }`) silently kills Tailwind
 * padding/margin utilities.
 */

const NAVY = '#0b1c34'
const EMERALD = '#059669'
const GOLD = '#d9a441'

const cardStyle = {
  background: '#fff',
  borderRadius: 18,
  border: '1px solid #e2e8f0',
  boxShadow: '0 2px 12px rgba(11,28,52,0.05)',
  padding: 'clamp(16px, 4vw, 22px)',
  boxSizing: 'border-box',
  minWidth: 0,
}

const SectionHeader = ({ icon, iconBg, iconColor, title, desc, badge }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16, minWidth: 0 }}>
    <div style={{
      width: 42, height: 42, borderRadius: 12, flexShrink: 0,
      background: iconBg, color: iconColor,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      border: '1px solid rgba(11,28,52,0.05)',
    }}>
      {icon}
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: 16.5, fontWeight: 700, color: NAVY, lineHeight: 1.35 }}>{title}</h2>
        {badge}
      </div>
      {desc && (
        <p style={{ fontSize: 13, color: '#64748b', marginTop: 4, lineHeight: 1.65 }}>{desc}</p>
      )}
    </div>
  </div>
)

const AdminBadge = () => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', gap: 4,
    fontSize: 11.5, fontWeight: 700, color: '#92400e',
    background: '#fef3c7', border: '1px solid #fde68a',
    borderRadius: 999, padding: '2px 9px', lineHeight: 1.5,
  }}>
    <MdAdminPanelSettings style={{ fontSize: 13 }} /> শুধু অ্যাডমিন
  </span>
)

const ToggleRow = ({ icon, label, hint, checked, onToggle, pending, danger }) => {
  const onColor = danger ? '#dc2626' : EMERALD
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      background: checked ? (danger ? '#fef2f2' : '#ecfdf5') : '#f8fafc',
      border: `1px solid ${checked ? (danger ? '#fecaca' : '#a7f3d0') : '#e2e8f0'}`,
      borderRadius: 14, padding: '12px 14px', minWidth: 0,
      transition: 'background 0.25s ease, border-color 0.25s ease',
    }}>
      <div style={{
        width: 38, height: 38, borderRadius: 10, flexShrink: 0,
        background: checked ? (danger ? '#fee2e2' : '#d1fae5') : '#eef2f6',
        color: checked ? onColor : '#94a3b8',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.25s ease',
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 14.5, fontWeight: 600, color: '#1e293b', lineHeight: 1.4 }}>{label}</p>
        <p style={{ fontSize: 12, color: checked ? onColor : '#94a3b8', marginTop: 2, fontWeight: 600 }}>
          {pending ? 'সংরক্ষণ হচ্ছে...' : checked ? hint.on : hint.off}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={pending}
        onClick={onToggle}
        className="settings-switch"
        style={{
          width: 54, height: 32, borderRadius: 999, flexShrink: 0,
          border: 'none', padding: 0, position: 'relative',
          background: checked
            ? (danger ? 'linear-gradient(135deg,#ef4444,#dc2626)' : 'linear-gradient(135deg,#10b981,#059669)')
            : '#cbd5e1',
          boxShadow: checked ? `0 4px 12px ${danger ? 'rgba(220,38,38,0.3)' : 'rgba(5,150,105,0.3)'}` : 'inset 0 1px 3px rgba(15,23,42,0.15)',
          cursor: pending ? 'wait' : 'pointer',
          opacity: pending ? 0.65 : 1,
          transition: 'background 0.25s ease, box-shadow 0.25s ease, opacity 0.2s ease',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <span style={{
          position: 'absolute', top: 4, left: 4, width: 24, height: 24, borderRadius: '50%',
          background: '#fff', boxShadow: '0 2px 6px rgba(15,23,42,0.25)',
          transform: checked ? 'translateX(22px)' : 'translateX(0)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
        }} />
      </button>
    </div>
  )
}

const Spinner = ({ light }) => (
  <span className="spinner" style={{
    width: 18, height: 18, flexShrink: 0, borderRadius: '50%',
    border: `2.5px solid ${light ? 'rgba(255,255,255,0.35)' : '#cbd5e1'}`,
    borderTopColor: light ? '#fff' : EMERALD,
    display: 'inline-block',
  }} />
)

const SettingsPage = () => {
  const isAdmin = useAuthStore(selectIsAdmin)
  const user = useAuthStore((state) => state.user)
  const role = useAuthStore((state) => state.role)
  const allowEdit = useAuthStore((state) => state.allowOwnEdit)
  const allowDelete = useAuthStore((state) => state.allowOwnDelete)
  const [pendingToggle, setPendingToggle] = useState(null)

  const toggleAllowEdit = async () => {
    if (pendingToggle) return
    setPendingToggle('edit')
    try {
      const { error } = await updateOwnToggles({ allowOwnEdit: !allowEdit })
      if (error) toast.error('সেটিং সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setPendingToggle(null)
    }
  }
  const toggleAllowDelete = async () => {
    if (pendingToggle) return
    setPendingToggle('delete')
    try {
      const { error } = await updateOwnToggles({ allowOwnDelete: !allowDelete })
      if (error) toast.error('সেটিং সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setPendingToggle(null)
    }
  }
  const [backupLoading, setBackupLoading] = useState(false)
  const [restoreLoading, setRestoreLoading] = useState(false)
  const [cloudBackups, setCloudBackups] = useState([])
  const [fetchingBackups, setFetchingBackups] = useState(false)
  const fileInputRef = useRef(null)

  const loadCloudBackups = async () => {
    setFetchingBackups(true)
    try {
      const files = await getCloudBackups()
      setCloudBackups(files || [])
    } catch (err) {
      console.error('Failed to load cloud backups', err)
    } finally {
      setFetchingBackups(false)
    }
  }

  useEffect(() => {
    loadCloudBackups()
  }, [])

  const handleBackup = async () => {
    if (!isAdmin) return toast.error('শুধু admin ব্যাকআপ নিতে পারবেন।')
    setBackupLoading(true)
    try {
      // backupService-এর একই code: paginationসহ সব row, কোনো টেবিল
      // fail হলে আংশিক backup না বানিয়ে error দেখাবে
      const jsonString = await generateBackupData()
      const blob = new Blob([jsonString], { type: 'application/json' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.style.display = 'none'
      a.href = url
      a.download = `brac_backup_${todayDhaka()}.json`
      document.body.appendChild(a)
      a.click()

      setTimeout(() => {
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
        toast.success('ব্যাকআপ সফলভাবে ডাউনলোড হয়েছে!')
      }, 1000)
    } catch (err) {
      console.error(err)
      toast.error(`ব্যাকআপ তৈরি করা যায়নি: ${err.message}`)
    } finally {
      setBackupLoading(false)
    }
  }

  const handleRestore = async (event) => {
    if (!isAdmin) { event.target.value = ''; return toast.error('শুধু admin রিস্টোর করতে পারবেন।') }
    const file = event.target.files[0]
    if (!file) return

    if (!window.confirm('আপনি কি নিশ্চিত যে আপনি এই ব্যাকআপ থেকে ডাটা রিস্টোর করতে চান? এটি সাইটের বর্তমান ডাটা ওভাররাইট করবে! রিস্টোরের আগে বর্তমান ডাটার একটি ব্যাকআপ ক্লাউডে রাখা হবে।')) {
      event.target.value = ''
      return
    }

    setRestoreLoading(true)
    const reader = new FileReader()

    reader.onload = async (e) => {
      try {
        const backupData = JSON.parse(e.target.result)
        const restoreResult = await restoreDataToDB(backupData)
        const restoreMessage = describeRestoreResult(restoreResult)
        if (restoreResult.allOk) {
          toast.success(restoreMessage, { duration: 10000 })
          setTimeout(() => window.location.reload(), 1200)
        } else {
          toast.error(restoreMessage, { duration: 10000 })
        }
      } catch (err) {
        toast.error(err.message || 'ফাইলটি সঠিক নয় অথবা রিস্টোর করতে সমস্যা হয়েছে।')
        console.error(err)
      } finally {
        setRestoreLoading(false)
        if (fileInputRef.current) fileInputRef.current.value = ''
      }
    }

    reader.onerror = () => {
      toast.error('ফাইলটি পড়তে সমস্যা হয়েছে।')
      setRestoreLoading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }

    reader.readAsText(file)
  }

  const handleInstantCloudBackup = async () => {
    if (!isAdmin) return toast.error('শুধু admin ব্যাকআপ নিতে পারবেন।')
    setBackupLoading(true)
    try {
      const todayStr = todayDhaka()
      const timeStr = dhakaTimeString()
      const fileName = `manual_cloud_backup_${todayStr}_${timeStr}.json`

      const jsonString = await generateBackupData()
      await uploadBackupToCloud(jsonString, fileName)

      toast.success('ক্লাউডে ব্যাকআপ সফলভাবে সেভ হয়েছে!')
      loadCloudBackups() // Refresh the list
    } catch (err) {
      console.error(err)
      toast.error(`ক্লাউডে ব্যাকআপ সেভ করা যায়নি: ${err.message}`)
    } finally {
      setBackupLoading(false)
    }
  }

  const handleCloudRestore = async (fileName) => {
    if (!isAdmin) return toast.error('শুধু admin রিস্টোর করতে পারবেন।')
    if (!window.confirm(`আপনি কি নিশ্চিত যে আপনি '${fileName}' থেকে ডাটা রিস্টোর করতে চান? এটি সাইটের বর্তমান ডাটা ওভাররাইট করবে! রিস্টোরের আগে বর্তমান ডাটার একটি ব্যাকআপ ক্লাউডে রাখা হবে।`)) return

    setRestoreLoading(true)
    try {
      const backupData = await fetchCloudBackupData(fileName)
      const restoreResult = await restoreDataToDB(backupData)
      const restoreMessage = describeRestoreResult(restoreResult)
      if (restoreResult.allOk) {
        toast.success(restoreMessage, { duration: 10000 })
        setTimeout(() => window.location.reload(), 1200)
      } else {
        toast.error(restoreMessage, { duration: 10000 })
      }
    } catch (err) {
      toast.error(err.message || 'ক্লাউড থেকে রিস্টোর করতে সমস্যা হয়েছে।')
      console.error(err)
    } finally {
      setRestoreLoading(false)
    }
  }

  const email = user?.email || ''
  const roleLabel = role === 'admin' ? 'অ্যাডমিন' : role === 'staff' ? 'স্টাফ' : null

  const primaryBtn = (loading) => ({
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    width: '100%', minHeight: 52, boxSizing: 'border-box',
    background: 'linear-gradient(135deg,#10b981,#059669)',
    color: '#fff', border: 'none', borderRadius: 13,
    padding: '12px 16px', fontSize: 14.5, fontWeight: 700,
    fontFamily: 'inherit', lineHeight: 1.4,
    cursor: loading ? 'not-allowed' : 'pointer',
    opacity: loading ? 0.75 : 1,
    boxShadow: '0 6px 16px rgba(5,150,105,0.28)',
    transition: 'transform 0.15s ease, box-shadow 0.2s ease, opacity 0.2s ease',
    WebkitTapHighlightColor: 'transparent',
  })

  const dangerOutlineBtn = (loading) => ({
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    width: '100%', minHeight: 52, boxSizing: 'border-box',
    background: '#fff', color: '#b91c1c',
    border: '1.5px solid #fecaca', borderRadius: 13,
    padding: '12px 16px', fontSize: 14.5, fontWeight: 700,
    fontFamily: 'inherit', lineHeight: 1.4,
    cursor: loading ? 'not-allowed' : 'pointer',
    opacity: loading ? 0.75 : 1,
    transition: 'background 0.2s ease, border-color 0.2s ease, transform 0.15s ease',
    WebkitTapHighlightColor: 'transparent',
  })

  const smallBtn = (variant, loading) => ({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    minHeight: 44, boxSizing: 'border-box',
    background: variant === 'emerald' ? '#ecfdf5' : '#f8fafc',
    border: `1px solid ${variant === 'emerald' ? '#a7f3d0' : '#e2e8f0'}`,
    color: variant === 'emerald' ? '#047857' : '#334155',
    padding: '9px 14px', borderRadius: 10, fontSize: 13,
    fontWeight: 700, fontFamily: 'inherit', lineHeight: 1.4,
    cursor: loading ? 'not-allowed' : 'pointer',
    opacity: loading ? 0.7 : 1,
    transition: 'background 0.2s ease, opacity 0.2s ease',
    WebkitTapHighlightColor: 'transparent',
  })

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      <style>{`
        @keyframes settingsFadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .settings-rise { animation: settingsFadeUp 0.5s cubic-bezier(0.22,1,0.36,1) both; }
        .settings-switch:focus-visible,
        .settings-btn:focus-visible {
          outline: 2px solid #10b981; outline-offset: 2px;
        }
        .settings-btn:active:not(:disabled) { transform: scale(0.985); }
        @media (prefers-reduced-motion: reduce) {
          .settings-rise { animation: none; }
        }
      `}</style>

      {/* ── Header banner ── */}
      <div className="settings-rise" style={{
        position: 'relative', overflow: 'hidden',
        background: 'linear-gradient(120deg,#0a1830 0%,#0d2242 55%,#0a2e2a 130%)',
        borderRadius: 20, padding: 'clamp(16px,4vw,24px)',
        boxShadow: '0 14px 34px rgba(8,20,38,0.28)',
        boxSizing: 'border-box', minWidth: 0,
      }}>
        <div aria-hidden="true" style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: 1,
          background: `linear-gradient(90deg, transparent, ${GOLD}66, rgba(52,211,153,0.55), transparent)`,
        }} />
        <div aria-hidden="true" style={{
          position: 'absolute', top: -70, right: -50, width: 200, height: 200, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'relative', display: 'flex', alignItems: 'center', gap: 14,
          flexWrap: 'wrap', minWidth: 0,
        }}>
          <BrandEmblem size={54} variant="topbar" />
          <div style={{ flex: '1 1 180px', minWidth: 0 }}>
            <h1 style={{
              fontSize: 24, fontWeight: 800, color: '#f8fafc', lineHeight: 1.3,
              display: 'flex', alignItems: 'center', gap: 9,
            }}>
              সেটিংস
              <MdSettings style={{ fontSize: 20, color: '#34d399', flexShrink: 0 }} />
            </h1>
            <p style={{ fontSize: 13, color: 'rgba(203,225,219,0.85)', marginTop: 3, lineHeight: 1.55 }}>
              সিস্টেমের বিভিন্ন নিয়ন্ত্রণ অপশন
            </p>
          </div>
          {email && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, minWidth: 0,
              background: 'rgba(148,197,184,0.08)',
              border: '1px solid rgba(148,197,184,0.18)',
              borderRadius: 14, padding: '9px 12px', boxSizing: 'border-box',
              maxWidth: '100%',
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                background: 'linear-gradient(135deg,#10b981,#047857)',
                color: '#fff', fontSize: 15, fontWeight: 800,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: "'Inter', sans-serif", textTransform: 'uppercase',
              }}>
                {email.charAt(0)}
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{
                  fontSize: 13, fontWeight: 600, color: '#f1f5f9', lineHeight: 1.35,
                  fontFamily: "'Inter', sans-serif",
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  maxWidth: 'min(52vw, 240px)',
                }}>
                  {email}
                </p>
                {roleLabel && (
                  <p style={{
                    fontSize: 11.5, fontWeight: 700, marginTop: 2,
                    color: role === 'admin' ? '#f5d08a' : '#6ee7b7',
                    display: 'flex', alignItems: 'center', gap: 4,
                  }}>
                    {role === 'admin'
                      ? <MdAdminPanelSettings style={{ fontSize: 13 }} />
                      : <MdPerson style={{ fontSize: 13 }} />}
                    {roleLabel} অ্যাকাউন্ট
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Permissions ── */}
      <section className="settings-rise" style={{ ...cardStyle, marginTop: 16, animationDelay: '0.07s' }}>
        <SectionHeader
          icon={<MdSecurity style={{ fontSize: 22 }} />}
          iconBg="#ecfdf5"
          iconColor={EMERALD}
          title="ডাটা সম্পাদনা ও মুছে ফেলা"
          desc="প্রতিটি ইউজার শুধু নিজের যোগ করা ডাটা এডিট/ডিলিট করতে পারবে, অন্য ইউজারের ডাটা কখনোই নয়। এই টগল দিয়ে আপনি নিজের ডাটার এডিট/ডিলিট অন/অফ করতে পারবেন — অফ থাকলে নিজের ডাটাও এডিট/ডিলিট হবে না।"
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <ToggleRow
            icon={<MdEditDocument style={{ fontSize: 20 }} />}
            label="নিজের ডাটা এডিট করতে পারব"
            hint={{ on: 'চালু আছে', off: 'বন্ধ আছে' }}
            checked={allowEdit}
            onToggle={toggleAllowEdit}
            pending={pendingToggle === 'edit'}
          />
          <ToggleRow
            icon={<MdDelete style={{ fontSize: 20 }} />}
            label="নিজের ডাটা ডিলিট করতে পারব"
            hint={{ on: 'চালু আছে', off: 'বন্ধ আছে' }}
            checked={allowDelete}
            onToggle={toggleAllowDelete}
            pending={pendingToggle === 'delete'}
            danger
          />
        </div>
      </section>

      {/* ── Backup & Restore ── */}
      <section className="settings-rise" style={{ ...cardStyle, marginTop: 16, animationDelay: '0.14s' }}>
        <SectionHeader
          icon={<MdBackup style={{ fontSize: 22 }} />}
          iconBg="#eff6ff"
          iconColor="#2563eb"
          title="ডাটা ব্যাকআপ ও রিস্টোর"
          badge={<AdminBadge />}
          desc="আপনার সাইটের সকল তথ্য (সদস্য, ভিও, লোন, কালেকশন ও নোট) একটি ফাইলে ব্যাকআপ করে রাখতে পারবেন এবং পরবর্তীতে যেকোনো সময় তা রিস্টোর করতে পারবেন।"
        />

        <div style={{
          display: 'grid', gap: 12,
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
        }}>
          <button
            type="button"
            className="settings-btn"
            onClick={handleBackup}
            disabled={backupLoading}
            style={primaryBtn(backupLoading)}
          >
            {backupLoading ? <Spinner light /> : <MdCloudDownload style={{ fontSize: 21, flexShrink: 0 }} />}
            {backupLoading ? 'ম্যানুয়াল ব্যাকআপ তৈরি হচ্ছে...' : 'ম্যানুয়াল ব্যাকআপ ডাউনলোড করুন'}
          </button>

          <div style={{ minWidth: 0 }}>
            <input
              type="file"
              accept=".json"
              ref={fileInputRef}
              onChange={handleRestore}
              style={{ display: 'none' }}
              aria-label="ব্যাকআপ ফাইল বেছে নিন"
            />
            <button
              type="button"
              className="settings-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={restoreLoading}
              style={dangerOutlineBtn(restoreLoading)}
            >
              {restoreLoading ? <Spinner /> : <MdCloudUpload style={{ fontSize: 21, flexShrink: 0 }} />}
              {restoreLoading ? 'রিস্টোর হচ্ছে...' : 'ম্যানুয়াল ব্যাকআপ থেকে রিস্টোর করুন'}
            </button>
          </div>
        </div>

        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 9,
          background: '#fffbeb', border: '1px solid #fde68a',
          padding: '11px 13px', borderRadius: 12, marginTop: 14,
        }}>
          <MdWarning style={{ color: '#d97706', fontSize: 18, flexShrink: 0, marginTop: 1 }} />
          <p style={{ fontSize: 12.5, color: '#92400e', lineHeight: 1.6 }}>
            সতর্কতা: রিস্টোর করলে বর্তমান ডাটার সাথে ব্যাকআপ ডাটা যুক্ত হবে এবং ওভাররাইট হতে পারে। রিস্টোরের আগে বর্তমান ডাটার একটি ব্যাকআপ ক্লাউডে রাখা হয়।
          </p>
        </div>

        <div style={{ borderTop: '1px dashed #e2e8f0', margin: '20px 0 16px' }} />

        {/* Cloud backups */}
        <div>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexWrap: 'wrap', gap: 10, marginBottom: 12, minWidth: 0,
          }}>
            <h3 style={{
              fontSize: 15, fontWeight: 700, color: NAVY,
              display: 'flex', alignItems: 'center', gap: 7,
            }}>
              <MdHistory style={{ color: EMERALD, fontSize: 19 }} />
              ক্লাউড ব্যাকআপ তালিকা
              {cloudBackups.length > 0 && (
                <span style={{
                  fontSize: 11.5, fontWeight: 700, color: '#047857',
                  background: '#ecfdf5', border: '1px solid #a7f3d0',
                  borderRadius: 999, padding: '1px 8px',
                }}>
                  {cloudBackups.length}টি
                </span>
              )}
            </h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="settings-btn"
                onClick={handleInstantCloudBackup}
                disabled={backupLoading}
                style={smallBtn('emerald', backupLoading)}
              >
                {backupLoading ? <Spinner /> : <MdCloudUpload style={{ fontSize: 16 }} />}
                এখনি ব্যাকআপ নিন
              </button>
              <button
                type="button"
                className="settings-btn"
                onClick={loadCloudBackups}
                disabled={fetchingBackups}
                style={smallBtn('slate', fetchingBackups)}
              >
                <MdRefresh style={{
                  fontSize: 16,
                  animation: fetchingBackups ? 'spin 0.8s linear infinite' : 'none',
                }} />
                রিফ্রেশ
              </button>
            </div>
          </div>

          {fetchingBackups ? (
            <div style={{
              padding: '22px 16px', textAlign: 'center',
              background: '#f8fafc', border: '1px dashed #e2e8f0', borderRadius: 14,
            }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 9 }}>
                <Spinner />
              </div>
              <p style={{ fontSize: 13, color: '#64748b' }}>লোড হচ্ছে...</p>
            </div>
          ) : cloudBackups.length === 0 ? (
            <div style={{
              padding: '22px 16px', textAlign: 'center',
              background: '#f8fafc', border: '1px dashed #e2e8f0', borderRadius: 14,
              color: '#64748b', fontSize: 13.5, lineHeight: 1.6,
            }}>
              কোনো ক্লাউড ব্যাকআপ পাওয়া যায়নি।
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {cloudBackups.map((file, index) => (
                <div key={file.name} style={{
                  display: 'flex', alignItems: 'center', gap: 11,
                  background: index === 0 ? '#f0fdf9' : '#f8fafc',
                  border: `1px solid ${index === 0 ? '#bbf7d0' : '#e2e8f0'}`,
                  borderRadius: 14, padding: '11px 13px', minWidth: 0,
                  boxSizing: 'border-box',
                }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                    background: index === 0 ? '#d1fae5' : '#eef2f6',
                    color: index === 0 ? EMERALD : '#64748b',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {index === 0
                      ? <MdCheckCircle style={{ fontSize: 20 }} />
                      : <MdHistory style={{ fontSize: 20 }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: 13, fontWeight: 700, color: '#0f172a', lineHeight: 1.45,
                      fontFamily: "'Inter', sans-serif", wordBreak: 'break-all',
                    }}>
                      {file.name}
                      {index === 0 && (
                        <span style={{
                          fontSize: 11, fontWeight: 700, color: '#047857',
                          fontFamily: "'Hind Siliguri', sans-serif",
                          marginLeft: 7, whiteSpace: 'nowrap',
                        }}>
                          সর্বশেষ
                        </span>
                      )}
                    </p>
                    <p style={{ fontSize: 12, color: '#64748b', marginTop: 2, lineHeight: 1.5 }}>
                      {new Date(file.created_at).toLocaleString('bn-BD', { timeZone: DHAKA_TIME_ZONE })} • {(file.metadata?.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    className="settings-btn"
                    onClick={() => handleCloudRestore(file.name)}
                    disabled={restoreLoading}
                    aria-label={`${file.name} থেকে রিস্টোর করুন`}
                    style={{
                      ...smallBtn('slate', restoreLoading),
                      color: '#b91c1c', borderColor: '#fecaca', background: '#fff',
                      flexShrink: 0,
                    }}
                  >
                    <MdRestore style={{ fontSize: 16 }} /> রিস্টোর
                  </button>
                </div>
              ))}
            </div>
          )}

          <p style={{
            fontSize: 12, color: '#94a3b8', marginTop: 13,
            textAlign: 'center', lineHeight: 1.6,
          }}>
            সিস্টেম প্রতিদিন স্বয়ংক্রিয়ভাবে ব্যাকআপ নেয় এবং শেষের ১০ দিনের ব্যাকআপ সংরক্ষণ করে।
          </p>
        </div>
      </section>

      <p className="settings-rise" style={{
        textAlign: 'center', fontSize: 12, color: '#94a3b8',
        marginTop: 18, animationDelay: '0.21s', lineHeight: 1.6,
      }}>
        SM BRAC PANEL · সংস্করণ v2.0
      </p>
    </div>
  )
}

export default SettingsPage
