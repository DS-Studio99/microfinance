import { currentYearDhaka, currentYearMonthDhaka, dhakaDatePlusDays } from './date'

// কিস্তি রিপোর্টের হিসাব (আগে ৭টি page-এ আলাদা আলাদা করে ছিল)।
// হিসাবের নিয়ম আগের মতোই — শুধু এক জায়গায় আনা হয়েছে।

// বিতরণের তারিখে মাস যোগ করে 'YYYY-MM-DD' (মাসের শেষ দিন clamp হয়)
export const addMonthsToDate = (baseDate, monthsToAdd) => {
  const d = new Date(baseDate.getTime())
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + monthsToAdd)
  const maxDays = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, maxDays))
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const dateNum = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${dateNum}`
}

// বিতরণের তারিখ string শক্তভাবে parse করা (YYYY-MM-DD / DD-MM-YYYY / slash)
export const parseDisbursementDate = (dateStr) => {
  if (!dateStr) return null
  const clean = String(dateStr).split('T')[0].split(' ')[0].trim()
  let y, m, d
  if (clean.includes('-')) {
    const p = clean.split('-')
    if (p.length === 3) {
      if (p[0].length === 4) { y = parseInt(p[0], 10); m = parseInt(p[1], 10); d = parseInt(p[2], 10) }
      else if (p[2].length === 4) { y = parseInt(p[2], 10); m = parseInt(p[1], 10); d = parseInt(p[0], 10) }
    }
  } else if (clean.includes('/')) {
    const p = clean.split('/')
    if (p.length === 3) {
      if (p[0].length === 4) { y = parseInt(p[0], 10); m = parseInt(p[1], 10); d = parseInt(p[2], 10) }
      else if (p[2].length === 4) { y = parseInt(p[2], 10); m = parseInt(p[1], 10); d = parseInt(p[0], 10) }
    }
  }
  if (!y || !m || !d || isNaN(y) || isNaN(m) || isNaN(d)) {
    const dt = new Date(dateStr)
    return isNaN(dt.getTime()) ? null : dt
  }
  const dtObj = new Date(y, m - 1, d)
  return isNaN(dtObj.getTime()) ? null : dtObj
}

// তারিখ-ভিত্তিক রিপোর্ট (আজ / আগামীকাল / ৭ দিন পর):
// নির্ধারিত বা সম্ভাব্য তারিখ লক্ষ্য তারিখের সঙ্গে মিললেই তালিকায়
export const selectDateKistiMembers = (data, offsetDays) => {
  const targetDate = dhakaDatePlusDays(offsetDays)
  return (data || []).filter(m =>
    (m.loan_payment_date && m.loan_payment_date === targetDate) ||
    (m.expected_payment_date && m.expected_payment_date === targetDate)
  )
}

// ক্রম-ভিত্তিক রিপোর্ট (১ম / ২য় / শেষ-১২তম কিস্তি):
// বিতরণ + months মাস চলতি মাসে পড়লে এবং এই মাসে পরিশোধ না হলে
export const selectInstallmentKistiMembers = (data, months, dateField) => {
  const currentYM = currentYearMonthDhaka()
  const list = []
  ;(data || []).forEach(m => {
    if (!m.loan_disbursement_date) return
    if (m.loan_cleared_date) return
    const d = parseDisbursementDate(m.loan_disbursement_date)
    if (!d) return
    const kistiDate = addMonthsToDate(d, months)
    if (kistiDate.startsWith(currentYM)) {
      const paidThisMonth = m.last_paid_date && m.last_paid_date.startsWith(currentYM)
      if (!paidThisMonth) {
        list.push({ ...m, [dateField]: kistiDate })
      }
    }
  })
  return list
}

// চলতি বছরের রিপোর্ট: চলতি বছরে বিতরণ করা ঋণের, চলতি মাস পর্যন্ত
// অপরিশোধিত কিস্তির সংখ্যা (নিয়ম আগের মতোই)
export const selectCurrentYearKistiMembers = (data) => {
  const currentYM = currentYearMonthDhaka()
  const currentYear = currentYearDhaka()
  const list = []
  ;(data || []).forEach(m => {
    if (!m.loan_disbursement_date) return
    if (m.loan_cleared_date) return
    const d = parseDisbursementDate(m.loan_disbursement_date)
    if (!d || d.getFullYear() !== currentYear) return
    let countCurrentYear = 0
    const datesCurrentYear = []
    for (let i = 1; i <= 12; i++) {
      const kistiDateStr = addMonthsToDate(d, i)
      const kistiYM = kistiDateStr.substring(0, 7)
      if (kistiYM > currentYM) break
      if (Number(kistiDateStr.substring(0, 4)) === currentYear) {
        const paidThisMonth = m.last_paid_date && m.last_paid_date.startsWith(kistiYM)
        if (!paidThisMonth) {
          countCurrentYear++
          datesCurrentYear.push(kistiDateStr)
        }
      }
    }
    if (countCurrentYear > 0) {
      list.push({ ...m, countCurrentYear, datesCurrentYear })
    }
  })
  return list
}
