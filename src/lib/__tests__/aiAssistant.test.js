import { describe, it, expect } from 'vitest'
import { parseCommand, normalizeCommand, bnToEnDigits, enToBnDigits } from '../aiAssistant'

describe('bnToEnDigits / enToBnDigits', () => {
  it('converts Bengali digits', () => {
    expect(bnToEnDigits('৩০ নাম্বার ১৪')).toBe('30 নাম্বার 14')
    expect(enToBnDigits(3014)).toBe('৩০১৪')
  })
})

describe('normalizeCommand', () => {
  it('converts number words', () => {
    expect(normalizeCommand('ত্রিশ নাম্বার ভিও')).toContain('30')
    expect(normalizeCommand('চৌদ্দ নাম্বার সদস্য')).toContain('14')
  })
})

describe('parseCommand — mark_paid', () => {
  it('Samrat example: VO code + member + কিস্তি দিয়েছে', () => {
    const r = parseCommand('৩০ নাম্বার VO কোডে ১৪ নাম্বার সদস্য আজকে কিস্তি দিয়েছে')
    expect(r.intent).toBe('mark_paid')
    expect(r.voNumber).toBe(30)
    expect(r.memberNumber).toBe(14)
  })
  it('number words variant', () => {
    const r = parseCommand('ত্রিশ নাম্বার ভিও কোডে চৌদ্দ নাম্বার সদস্য কিস্তি দিয়েছে')
    expect(r.intent).toBe('mark_paid')
    expect(r.voNumber).toBe(30)
    expect(r.memberNumber).toBe(14)
  })
  it('vo-first variant with পরিশোধ', () => {
    const r = parseCommand('VO 5 সদস্য 9 পরিশোধ করেছে')
    expect(r.intent).toBe('mark_paid')
    expect(r.voNumber).toBe(5)
    expect(r.memberNumber).toBe(9)
  })
  it('জমা দিয়েছে variant', () => {
    const r = parseCommand('ভিও কোড ১২, ৩ নাম্বার সদস্য টাকা জমা দিয়েছে')
    expect(r.intent).toBe('mark_paid')
    expect(r.voNumber).toBe(12)
    expect(r.memberNumber).toBe(3)
  })
})

describe('parseCommand — queries', () => {
  it('today kisti', () => {
    expect(parseCommand('আজ কার কার কিস্তি আছে?')).toMatchObject({ intent: 'kisti_query', offsetDays: 0 })
  })
  it('tomorrow kisti amount', () => {
    expect(parseCommand('আগামীকাল কত টাকার কিস্তি?')).toMatchObject({ intent: 'kisti_query', offsetDays: 1 })
  })
  it('due top / receivable / late', () => {
    expect(parseCommand('সবচেয়ে বেশি বকেয়া কার?').intent).toBe('due_top')
    expect(parseCommand('মোট পাওনা কত?').intent).toBe('total_receivable')
    expect(parseCommand('লেটকারী কয়জন?').intent).toBe('late_count')
  })
  it('member info by vo+member', () => {
    expect(parseCommand('৩০ নাম্বার ভিও ১৪ নাম্বার সদস্য')).toMatchObject({ intent: 'member_info', voNumber: 30, memberNumber: 14 })
  })
  it('vo info', () => {
    expect(parseCommand('৫ নাম্বার ভিও-তে কয়জন আছে')).toMatchObject({ intent: 'vo_info', voNumber: 5 })
  })
})

describe('parseCommand — navigate / unknown', () => {
  it('navigate due report', () => {
    expect(parseCommand('বকেয়া রিপোর্ট খোলো')).toMatchObject({ intent: 'navigate', route: '/due-report' })
  })
  it('navigate members', () => {
    expect(parseCommand('সদস্য পেজে যাও')).toMatchObject({ intent: 'navigate', route: '/members' })
  })
  it('unknown', () => {
    expect(parseCommand('আজ আবহাওয়া কেমন').intent).toBe('unknown')
  })
})
