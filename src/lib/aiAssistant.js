// AI সহকারীর বাংলা কমান্ড parser (offline, rule-based)।
// ভয়েস (Web Speech API) বা লেখা — দুটোই এই parser দিয়ে বোঝা হয়।

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'

export const bnToEnDigits = (text) =>
  String(text || '').replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))

export const enToBnDigits = (value) =>
  String(value ?? '').replace(/\d/g, (d) => BN_DIGITS[Number(d)])

const NUMBER_WORDS = {
  'শূন্য': 0, 'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'পাচ': 5,
  'ছয়': 6, 'সাত': 7, 'আট': 8, 'নয়': 9, 'দশ': 10,
  'এগারো': 11, 'বারো': 12, 'তেরো': 13, 'চৌদ্দ': 14, 'চোদ্দ': 14, 'পনেরো': 15,
  'ষোলো': 16, 'সতেরো': 17, 'আঠারো': 18, 'উনিশ': 19, 'বিশ': 20,
  'একুশ': 21, 'বাইশ': 22, 'তেইশ': 23, 'চব্বিশ': 24, 'পঁচিশ': 25,
  'ছাব্বিশ': 26, 'সাতাশ': 27, 'আটাশ': 28, 'ঊনত্রিশ': 29, 'ত্রিশ': 30,
  'একত্রিশ': 31, 'বত্রিশ': 32, 'তেত্রিশ': 33, 'চৌত্রিশ': 34, 'পঁয়ত্রিশ': 35,
  'ছত্রিশ': 36, 'সাঁইত্রিশ': 37, 'আটত্রিশ': 38, 'ঊনচল্লিশ': 39, 'চল্লিশ': 40,
  'পঞ্চাশ': 50, 'ষাট': 60, 'সত্তর': 70, 'আশি': 80, 'নব্বই': 90, 'একশো': 100, 'শত': 100,
}

// সংখ্যা-শব্দকে অঙ্কে বদলানো (লম্বা শব্দ আগে, যাতে আংশিক মিল না হয়)
export const wordsToDigits = (text) => {
  let out = ` ${text} `
  Object.keys(NUMBER_WORDS)
    .sort((a, b) => b.length - a.length)
    .forEach((word) => {
      out = out.split(` ${word} `).join(` ${NUMBER_WORDS[word]} `)
    })
  return out.trim()
}

export const normalizeCommand = (text) =>
  wordsToDigits(
    bnToEnDigits(String(text || '').toLowerCase())
      .replace(/[।.!?,;:()[\]{}"'`\-–—]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  )

const NAV_ROUTES = [
  { route: '/dashboard', label: 'ড্যাশবোর্ড', keys: ['ড্যাশবোর্ড', 'dashboard', 'হোম'] },
  { route: '/members', label: 'সদস্য তালিকা', keys: ['সদস্য তালিকা', 'সদস্য পেজ', 'সব সদস্য', 'members'] },
  { route: '/vo-list', label: 'ভিও তালিকা', keys: ['ভিও তালিকা', 'vo তালিকা', 'ভিও পেজ'] },
  { route: '/due-report', label: 'বকেয়া রিপোর্ট', keys: ['বকেয়া রিপোর্ট', 'বকেয়া পেজ'] },
  { route: '/late-payers', label: 'লেটকারী', keys: ['লেটকারী পেজ', 'লেটকারীর তালিকা'] },
  { route: '/today-kisti', label: 'আজকের কিস্তি', keys: ['আজকের কিস্তি পেজ'] },
  { route: '/collections', label: 'কালেকশন', keys: ['কালেকশন পেজ', 'কালেকশনে'] },
  { route: '/new-loan', label: 'নতুন লোন', keys: ['নতুন লোন পেজ', 'লোন পেজ'] },
  { route: '/book-collection', label: 'বই সংগ্রহ', keys: ['বই সংগ্রহ', 'বই কালেকশন'] },
  { route: '/notes', label: 'নোট', keys: ['নোট পেজ', 'নোটে'] },
  { route: '/unwritten-khata', label: 'খাতা', keys: ['খাতা পেজ', 'খাতায়'] },
  { route: '/settings', label: 'সেটিংস', keys: ['সেটিংস', 'settings'] },
]

const PAID_KEYS = [
  'কিস্তি দিয়েছে', 'কিস্তি দিছে', 'কিস্তি দিলো', 'কিস্তি দিল', 'কিস্তি জমা',
  'পরিশোধ করেছে', 'পরিশোধ করছে', 'পরিশোধ দিয়েছে', 'পরিশোধ হিসেবে',
  'টাকা দিয়েছে', 'টাকা জমা', 'জমা দিয়েছে', 'পেমেন্ট করেছে', 'paid',
]

export const extractVoMember = (normalized) => {
  let voNumber = null
  let memberNumber = null

  // "30 নাম্বার vo কোডে 14 নাম্বার সদস্য" / "vo 30 সদস্য 14" / "ভিও কোড 30"
  const voPatterns = [
    /(\d+)\s*(?:নাম্বার|নম্বর|নং)\s*(?:vo|ভিও|ভি ও)/,
    /(?:vo|ভিও|ভি ও)\s*(?:কোডে|কোড)?\s*(?:নাম্বার|নম্বর|নং)?\s*(\d+)/,
    /(\d+)\s*(?:vo|ভিও|ভি ও)/,
    /কোডে?\s*(?:নাম্বার|নম্বর|নং)?\s*(\d+)/,
  ]
  for (const re of voPatterns) {
    const m = normalized.match(re)
    if (m) { voNumber = Number(m[1]); break }
  }

  const memberPatterns = [
    /(\d+)\s*(?:নাম্বার|নম্বর|নং)\s*(?:সদস্য|মেম্বার)/,
    /(?:সদস্য|মেম্বার)\s*(?:নাম্বার|নম্বর|নং)?\s*(\d+)/,
  ]
  for (const re of memberPatterns) {
    const m = normalized.match(re)
    if (m) { memberNumber = Number(m[1]); break }
  }

  return { voNumber, memberNumber }
}

export const parseCommand = (rawText) => {
  const text = normalizeCommand(rawText)
  if (!text) return { intent: 'unknown', text }

  const { voNumber, memberNumber } = extractVoMember(text)
  const has = (...keys) => keys.some((k) => text.includes(k))

  // ১) কিস্তি পরিশোধ (সবচেয়ে গুরুত্বপূর্ণ — confirm ছাড়া কখনো mutate নয়)
  if (has(...PAID_KEYS) || (has('পরিশোধ') && voNumber !== null)) {
    return { intent: 'mark_paid', text, voNumber, memberNumber }
  }

  // ২) পেজে যাওয়া
  if (has('যাও', 'খোলো', 'খুলো', 'দেখাও', 'নিয়ে যাও', 'পেজ')) {
    const nav = NAV_ROUTES.find((n) => n.keys.some((k) => text.includes(k)))
    if (nav && !has('কার', 'কত', 'কয়জন')) {
      return { intent: 'navigate', text, route: nav.route, label: nav.label }
    }
  }

  // ৩) কিস্তি প্রশ্ন (আজ / আগামীকাল / ৭ দিন)
  if (has('কিস্তি') && has('কার', 'কত', 'কয়জন', 'কাদের', 'আছে', 'তালিকা')) {
    const offsetDays = has('আগামীকাল', 'কালকে', 'কাল') ? 1 : has('৭ দিন', '7 দিন', 'সাত দিন', 'এক সপ্তাহ') ? 7 : 0
    return { intent: 'kisti_query', text, offsetDays, voNumber }
  }

  // ৪) বকেয়া / পাওনা / লেটকারী
  if (has('সবচেয়ে বেশি বকেয়া', 'বেশি বকেয়া কার', 'বড় বকেয়া')) {
    return { intent: 'due_top', text }
  }
  if (has('মোট পাওনা', 'মোট বকেয়া', 'কত টাকা পাওনা', 'পাওনা কত')) {
    return { intent: 'total_receivable', text }
  }
  if (has('লেটকারী') && has('কয়জন', 'কতজন', 'কারা', 'কত')) {
    return { intent: 'late_count', text }
  }
  if (has('বকেয়া') && has('কয়জন', 'কতজন', 'কারা')) {
    return { intent: 'due_count', text }
  }

  // ৫) ভিও তথ্য
  if (voNumber !== null && memberNumber === null && has('ভিও', 'vo')) {
    return { intent: 'vo_info', text, voNumber }
  }

  // ৬) সদস্য তথ্য (নম্বর দিয়ে বা নাম দিয়ে)
  if (voNumber !== null && memberNumber !== null) {
    return { intent: 'member_info', text, voNumber, memberNumber }
  }
  if (has('তথ্য', 'খোঁজ', 'খুঁজ', 'কে এই', 'নাম বলো')) {
    const query = text
      .replace(/তথ্য|খোঁজ|খুঁজে|খুঁজ|দেখাও|বলো|সদস্য|এর|কে এই/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return { intent: 'member_search', text, query }
  }

  if (has('সাহায্য', 'help', 'কী কী পারো', 'কি কি পারো', 'কী পারো')) {
    return { intent: 'help', text }
  }
  if (has('হ্যালো', 'হাই', 'আসসালামু', 'সালাম')) {
    return { intent: 'greeting', text }
  }

  return { intent: 'unknown', text, voNumber, memberNumber }
}

export const EXAMPLE_COMMANDS = [
  '৩০ নাম্বার VO কোডে ১৪ নাম্বার সদস্য আজকে কিস্তি দিয়েছে',
  'আজ কার কার কিস্তি আছে?',
  'আগামীকাল কত টাকার কিস্তি?',
  'সবচেয়ে বেশি বকেয়া কার?',
  'মোট পাওনা কত?',
  'লেটকারী কয়জন?',
  'বকেয়া রিপোর্ট খোলো',
]
