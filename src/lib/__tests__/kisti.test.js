import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  addMonthsToDate,
  parseDisbursementDate,
  selectDateKistiMembers,
  selectInstallmentKistiMembers,
  selectCurrentYearKistiMembers,
} from '../kisti'

// সব selector-এর "আজ" স্থির: ঢাকায় 2027-03-15 সকাল ১০টা
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2027-03-15T04:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('addMonthsToDate', () => {
  it('সাধারণ মাস যোগ', () => {
    expect(addMonthsToDate(new Date(2027, 0, 10), 1)).toBe('2027-02-10')
    expect(addMonthsToDate(new Date(2027, 0, 10), 12)).toBe('2028-01-10')
  })

  it('মাসের শেষ দিন clamp হয় (31 Jan → 28 Feb)', () => {
    expect(addMonthsToDate(new Date(2027, 0, 31), 1)).toBe('2027-02-28')
    expect(addMonthsToDate(new Date(2028, 0, 31), 1)).toBe('2028-02-29') // leap year
    expect(addMonthsToDate(new Date(2027, 2, 31), 1)).toBe('2027-04-30')
  })

  it('বছর সীমানা পেরোয়', () => {
    expect(addMonthsToDate(new Date(2026, 11, 15), 2)).toBe('2027-02-15')
  })
})

describe('parseDisbursementDate', () => {
  it('YYYY-MM-DD ও DD-MM-YYYY দুটোই parse হয়', () => {
    const a = parseDisbursementDate('2027-01-10')
    expect([a.getFullYear(), a.getMonth(), a.getDate()]).toEqual([2027, 0, 10])
    const b = parseDisbursementDate('10-01-2027')
    expect([b.getFullYear(), b.getMonth(), b.getDate()]).toEqual([2027, 0, 10])
  })

  it('slash ও ISO datetime parse হয়', () => {
    const a = parseDisbursementDate('2027/01/10')
    expect([a.getFullYear(), a.getMonth(), a.getDate()]).toEqual([2027, 0, 10])
    const b = parseDisbursementDate('2027-01-10T00:00:00.000Z')
    expect(b).not.toBeNull()
    expect(b.getFullYear()).toBe(2027)
  })

  it('খালি/ভুল তারিখে null', () => {
    expect(parseDisbursementDate(null)).toBeNull()
    expect(parseDisbursementDate('')).toBeNull()
    expect(parseDisbursementDate(undefined)).toBeNull()
    expect(parseDisbursementDate('তারিখ নেই')).toBeNull()
  })
})

describe('selectDateKistiMembers (আজ/আগামীকাল/৭ দিন)', () => {
  const members = [
    { id: 1, loan_payment_date: '2027-03-15' },
    { id: 2, expected_payment_date: '2027-03-15' },
    { id: 3, loan_payment_date: '2027-03-16' },
    { id: 4, loan_payment_date: '2027-03-22', expected_payment_date: '2027-03-15' },
    { id: 5 },
  ]

  it('offset 0 = আজকের কিস্তি (নির্ধারিত বা সম্ভাব্য তারিখ)', () => {
    expect(selectDateKistiMembers(members, 0).map((m) => m.id)).toEqual([1, 2, 4])
  })

  it('offset 1 = আগামীকাল, offset 7 = ৭ দিন পর', () => {
    expect(selectDateKistiMembers(members, 1).map((m) => m.id)).toEqual([3])
    expect(selectDateKistiMembers(members, 7).map((m) => m.id)).toEqual([4])
  })

  it('খালি/null data-তে খালি তালিকা', () => {
    expect(selectDateKistiMembers([], 0)).toEqual([])
    expect(selectDateKistiMembers(null, 0)).toEqual([])
  })
})

describe('selectInstallmentKistiMembers (১ম/২য়/শেষ কিস্তি)', () => {
  it('১ম কিস্তি: গত মাসে বিতরণ, এই মাসে পরিশোধ হয়নি', () => {
    const data = [
      { id: 1, loan_disbursement_date: '2027-02-10' },
      { id: 2, loan_disbursement_date: '2027-02-10', last_paid_date: '2027-03-05' }, // এই মাসে পরিশোধিত
      { id: 3, loan_disbursement_date: '2027-01-10' }, // ১ম কিস্তি ছিল ফেব্রুয়ারিতে
      { id: 4, loan_disbursement_date: '2027-02-10', loan_cleared_date: '2027-03-01' }, // ঋণ শেষ
      { id: 5 }, // বিতরণের তারিখ নেই
      { id: 6, loan_disbursement_date: 'ভুল তারিখ' },
    ]
    const list = selectInstallmentKistiMembers(data, 1, 'first_kisti_date')
    expect(list.map((m) => m.id)).toEqual([1])
    expect(list[0].first_kisti_date).toBe('2027-03-10')
  })

  it('২য় কিস্তি: দুই মাস আগে বিতরণ', () => {
    const data = [{ id: 1, loan_disbursement_date: '2027-01-20' }]
    const list = selectInstallmentKistiMembers(data, 2, 'second_kisti_date')
    expect(list).toHaveLength(1)
    expect(list[0].second_kisti_date).toBe('2027-03-20')
  })

  it('শেষ (১২তম) কিস্তি: এক বছর আগে বিতরণ', () => {
    const data = [{ id: 1, loan_disbursement_date: '2026-03-05' }]
    const list = selectInstallmentKistiMembers(data, 12, 'last_kisti_date')
    expect(list).toHaveLength(1)
    expect(list[0].last_kisti_date).toBe('2027-03-05')
  })
})

describe('selectCurrentYearKistiMembers (চলতি বছর)', () => {
  it('চলতি বছরে বিতরণ: চলতি মাস পর্যন্ত অপরিশোধিত কিস্তি গোনে', () => {
    // বিতরণ 2027-01-10 → কিস্তি ফেব্রুয়ারি ও মার্চ (এপ্রিল এখনো আসেনি)
    const data = [{ id: 1, loan_disbursement_date: '2027-01-10' }]
    const list = selectCurrentYearKistiMembers(data)
    expect(list).toHaveLength(1)
    expect(list[0].countCurrentYear).toBe(2)
    expect(list[0].datesCurrentYear).toEqual(['2027-02-10', '2027-03-10'])
  })

  it('এই মাসে পরিশোধ হলে সেই মাস বাদ', () => {
    const data = [{ id: 1, loan_disbursement_date: '2027-01-10', last_paid_date: '2027-03-05' }]
    const list = selectCurrentYearKistiMembers(data)
    expect(list[0].countCurrentYear).toBe(1)
    expect(list[0].datesCurrentYear).toEqual(['2027-02-10'])
  })

  it('আগের বছরে বিতরণ করা ঋণ বাদ (নিয়ম অপরিবর্তিত)', () => {
    const data = [{ id: 1, loan_disbursement_date: '2026-12-10' }]
    expect(selectCurrentYearKistiMembers(data)).toEqual([])
  })

  it('ঋণ শেষ / কিস্তি এখনো শুরু হয়নি হলে বাদ', () => {
    const data = [
      { id: 1, loan_disbursement_date: '2027-01-10', loan_cleared_date: '2027-02-01' },
      { id: 2, loan_disbursement_date: '2027-03-20' }, // ১ম কিস্তি এপ্রিলে
      { id: 3 },
    ]
    expect(selectCurrentYearKistiMembers(data)).toEqual([])
  })
})
