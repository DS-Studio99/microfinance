import { todayDhaka, DHAKA_TIME_ZONE } from './date'

// সদস্য-সংক্রান্ত format helper (আগে MemberCard.jsx থেকে export হতো;
// component ফাইল থেকে non-component export সরাতে এখানে আনা হয়েছে)

export const formatAddress = (m) => m.village || ''

export const formatMoney = (amount) => {
  if (!amount) return '—'
  return new Intl.NumberFormat('bn-BD').format(amount) + ' ৳'
}

export const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric', timeZone: DHAKA_TIME_ZONE })
}

export const getDaysOverdue = (date) => {
  if (!date) return null
  // Asia/Dhaka ক্যালেন্ডার-তারিখ ধরে দিনের পার্থক্য (রাত ১২টার পরেও ঠিক থাকে)
  const toDayNumber = (dateStr) => {
    const [y, m, d] = String(dateStr).split('T')[0].split('-').map(Number)
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000)
  }
  const diff = toDayNumber(todayDhaka()) - toDayNumber(date)
  return diff > 0 ? diff : null
}
