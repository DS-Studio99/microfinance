import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  dhakaDateParts,
  dhakaDateString,
  todayDhaka,
  dhakaDatePlusDays,
  currentYearDhaka,
  currentYearMonthDhaka,
  dhakaHour,
  dhakaTimeString,
  bengaliDigits,
} from '../date'

afterEach(() => {
  vi.useRealTimers()
})

describe('Asia/Dhaka তারিখের সীমানা', () => {
  it('বছর বদলের মুহূর্ত: ঢাকায় মধ্যরাতের ঠিক আগে ২০২৬', () => {
    // 2026-12-31T17:59:59Z = ঢাকায় 2026-12-31 23:59:59
    const before = new Date('2026-12-31T17:59:59Z')
    expect(dhakaDateParts(before)).toEqual({ year: 2026, month: 12, day: 31 })
    expect(currentYearDhaka(before)).toBe(2026)
    expect(currentYearMonthDhaka(before)).toBe('2026-12')
    expect(dhakaDateString(before)).toBe('2026-12-31')
  })

  it('বছর বদলের মুহূর্ত: ঢাকায় মধ্যরাত থেকে ২০২৭', () => {
    // 2026-12-31T18:00:00Z = ঢাকায় 2027-01-01 00:00:00
    const after = new Date('2026-12-31T18:00:00Z')
    expect(dhakaDateParts(after)).toEqual({ year: 2027, month: 1, day: 1 })
    expect(currentYearDhaka(after)).toBe(2027)
    expect(currentYearMonthDhaka(after)).toBe('2027-01')
    expect(dhakaDateString(after)).toBe('2027-01-01')
  })

  it('UTC তারিখের চেয়ে ঢাকা এগিয়ে: রাত ১২টা–সকাল ৬টায় আগের দিন নয়', () => {
    // 2027-06-15T20:00:00Z = ঢাকায় 2027-06-16 02:00
    const night = new Date('2027-06-15T20:00:00Z')
    expect(dhakaDateString(night)).toBe('2027-06-16')
    expect(dhakaHour(night)).toBe(2)
  })

  it('todayDhaka চলতি মুহূর্তের ঢাকা তারিখ দেয়', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T00:00:00Z')) // ঢাকায় সকাল ৬টা, ১ জানুয়ারি
    expect(todayDhaka()).toBe('2027-01-01')
    expect(currentYearDhaka()).toBe(2027)
  })
})

describe('dhakaDatePlusDays', () => {
  const base = new Date('2027-01-30T04:00:00Z') // ঢাকায় 2027-01-30 সকাল ১০টা

  it('আজ / আগামীকাল / ৭ দিন পর', () => {
    expect(dhakaDatePlusDays(0, base)).toBe('2027-01-30')
    expect(dhakaDatePlusDays(1, base)).toBe('2027-01-31')
    expect(dhakaDatePlusDays(7, base)).toBe('2027-02-06')
  })

  it('মাস ও বছর সীমানা পেরোয়', () => {
    const yearEnd = new Date('2026-12-31T04:00:00Z')
    expect(dhakaDatePlusDays(1, yearEnd)).toBe('2027-01-01')
    expect(dhakaDatePlusDays(-1, yearEnd)).toBe('2026-12-30')
  })

  it('leap year-এ ২৯ ফেব্রুয়ারি ঠিক থাকে', () => {
    const feb28 = new Date('2028-02-28T04:00:00Z')
    expect(dhakaDatePlusDays(1, feb28)).toBe('2028-02-29')
    const feb28Common = new Date('2027-02-28T04:00:00Z')
    expect(dhakaDatePlusDays(1, feb28Common)).toBe('2027-03-01')
  })
})

describe('সময় ও বাংলা অঙ্ক', () => {
  it('dhakaHour ও dhakaTimeString', () => {
    const morning = new Date('2027-03-15T04:05:06Z') // ঢাকায় 10:05:06
    expect(dhakaHour(morning)).toBe(10)
    expect(dhakaTimeString(morning)).toBe('10-05-06')
    const midnight = new Date('2026-12-31T18:00:00Z') // ঢাকায় 00:00:00
    expect(dhakaHour(midnight)).toBe(0)
    expect(dhakaTimeString(midnight)).toBe('00-00-00')
  })

  it('bengaliDigits সংখ্যাকে বাংলা অঙ্কে বদলায়', () => {
    expect(bengaliDigits(2027)).toBe('২০২৭')
    expect(bengaliDigits(0)).toBe('০')
    expect(bengaliDigits('কিস্তি 12')).toBe('কিস্তি ১২')
  })
})
