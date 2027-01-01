// বাংলাদেশ সময় (Asia/Dhaka) অনুযায়ী তারিখের helper।
//
// কেন: `new Date().toISOString().split('T')[0]` UTC তারিখ দেয়। বাংলাদেশ
// UTC+6, তাই রাত ১২টা–সকাল ৬টায় ওটা আগের দিনের তারিখ দিত — "আজকের
// কিস্তি", last_paid_date, collection date সব একদিন পিছিয়ে যেত।
// এখানকার সব function ডিভাইসের timezone যাই হোক, Asia/Dhaka ধরে হিসাব করে।

export const DHAKA_TIME_ZONE = 'Asia/Dhaka'

const datePartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: DHAKA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const timePartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: DHAKA_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

const pad2 = (n) => String(n).padStart(2, '0')

// কোনো মুহূর্তের (Date) Asia/Dhaka ক্যালেন্ডার-তারিখের অংশ: { year, month, day }
export const dhakaDateParts = (date = new Date()) => {
  const parts = {}
  for (const part of datePartsFormatter.formatToParts(date)) {
    if (part.type === 'year' || part.type === 'month' || part.type === 'day') {
      parts[part.type] = Number(part.value)
    }
  }
  return parts
}

// 'YYYY-MM-DD' — Asia/Dhaka তারিখ
export const dhakaDateString = (date = new Date()) => {
  const { year, month, day } = dhakaDateParts(date)
  return `${year}-${pad2(month)}-${pad2(day)}`
}

// আজকের Asia/Dhaka তারিখ 'YYYY-MM-DD'
export const todayDhaka = () => dhakaDateString(new Date())

// Asia/Dhaka আজ থেকে days দিন পরের/আগের তারিখ 'YYYY-MM-DD'
// (ক্যালেন্ডার-তারিখের উপর UTC অঙ্ক — মাস/বছর সীমানা ও leap year ঠিক থাকে)
export const dhakaDatePlusDays = (days, base = new Date()) => {
  const { year, month, day } = dhakaDateParts(base)
  const shifted = new Date(Date.UTC(year, month - 1, day + days))
  const y = shifted.getUTCFullYear()
  const m = pad2(shifted.getUTCMonth() + 1)
  const d = pad2(shifted.getUTCDate())
  return `${y}-${m}-${d}`
}

// চলতি Asia/Dhaka সাল (সংখ্যা, যেমন 2027)
export const currentYearDhaka = (date = new Date()) => dhakaDateParts(date).year

// চলতি Asia/Dhaka বছর-মাস 'YYYY-MM'
export const currentYearMonthDhaka = (date = new Date()) => {
  const { year, month } = dhakaDateParts(date)
  return `${year}-${pad2(month)}`
}

// Asia/Dhaka ঘণ্টা (0–23) — শুভেচ্ছা জাতীয় UI-এর জন্য
export const dhakaHour = (date = new Date()) => {
  const hourPart = timePartsFormatter
    .formatToParts(date)
    .find((part) => part.type === 'hour')
  return Number(hourPart.value) % 24
}

// 'HH-MM-SS' Asia/Dhaka সময় — backup ফাইলের নামের জন্য
export const dhakaTimeString = (date = new Date()) => {
  const parts = {}
  for (const part of timePartsFormatter.formatToParts(date)) {
    if (part.type === 'hour' || part.type === 'minute' || part.type === 'second') {
      parts[part.type] = part.value
    }
  }
  return `${pad2(Number(parts.hour) % 24)}-${parts.minute}-${parts.second}`
}

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

// সংখ্যাকে বাংলা অঙ্কে (যেমন 2027 → ২০২৭) — UI লেবেলের জন্য
export const bengaliDigits = (value) =>
  String(value).replace(/[0-9]/g, (digit) => BENGALI_DIGITS[Number(digit)])
