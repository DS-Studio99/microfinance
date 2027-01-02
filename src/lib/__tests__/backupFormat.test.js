import { describe, it, expect } from 'vitest'
import { BACKUP_TABLES, BACKUP_VERSION, validateBackupData, describeRestoreResult } from '../backupFormat'

const validV2 = () => ({
  _meta: {
    version: BACKUP_VERSION,
    created_at: '2027-01-02T03:00:00.000Z',
    date_dhaka: '2027-01-02',
    tables: [...BACKUP_TABLES],
    row_counts: { vo_groups: 1, members: 2, collections: 0, loan_applications: 0, book_collections: 0, notes: 0 },
  },
  vo_groups: [{ id: 'vo-1', vo_number: 1 }],
  members: [
    { id: 'm-1', name: 'সদস্য এক' },
    { id: 'm-2', name: 'সদস্য দুই' },
  ],
  collections: [],
  loan_applications: [],
  book_collections: [],
  notes: [],
})

describe('validateBackupData — গ্রহণযোগ্য ফাইল', () => {
  it('সঠিক v2 ফাইল গ্রহণ করে', () => {
    const result = validateBackupData(validV2())
    expect(result.version).toBe(2)
    expect(result.tables).toEqual(BACKUP_TABLES)
  })

  it('পুরোনো v1 ফাইল (_meta ছাড়া) গ্রহণ করে', () => {
    const result = validateBackupData({ members: [{ id: 1 }], vo_groups: [] })
    expect(result.version).toBe(1)
    expect(result.tables).toEqual(['vo_groups', 'members'])
  })
})

describe('validateBackupData — বাতিল ফাইল', () => {
  it('object না হলে বাতিল', () => {
    expect(() => validateBackupData(null)).toThrow(/সঠিক নয়/)
    expect(() => validateBackupData([])).toThrow(/সঠিক নয়/)
    expect(() => validateBackupData('backup')).toThrow(/সঠিক নয়/)
  })

  it('অজানা টেবিল/অংশ থাকলে বাতিল', () => {
    const data = validV2()
    data.secret_table = []
    expect(() => validateBackupData(data)).toThrow(/অজানা/)
  })

  it('_meta-তে অজানা টেবিল থাকলে বাতিল', () => {
    const data = validV2()
    data._meta.tables = ['members', 'hacked']
    expect(() => validateBackupData(data)).toThrow(/অজানা/)
  })

  it('সমর্থিত নয় এমন version বাতিল', () => {
    const data = validV2()
    data._meta.version = 99
    expect(() => validateBackupData(data)).toThrow(/version/)
  })

  it('row সংখ্যা না মিললে বাতিল (অসম্পূর্ণ ফাইল)', () => {
    const data = validV2()
    data._meta.row_counts.members = 379
    expect(() => validateBackupData(data)).toThrow(/row সংখ্যা মিলছে না/)
  })

  it('টেবিল array না হলে বাতিল', () => {
    expect(() => validateBackupData({ members: { id: 1 } })).toThrow(/array/)
  })

  it('কোনো টেবিলই না থাকলে বাতিল', () => {
    expect(() => validateBackupData({})).toThrow(/কোনো টেবিল/)
  })

  it('id ছাড়া row বাতিল', () => {
    expect(() => validateBackupData({ members: [{ name: 'id নেই' }] })).toThrow(/id ছাড়া/)
    expect(() => validateBackupData({ members: [{ id: '' }] })).toThrow(/id ছাড়া/)
    expect(() => validateBackupData({ members: [{ id: null }] })).toThrow(/id ছাড়া/)
  })

  it('একই id দুইবার থাকলে বাতিল', () => {
    expect(() => validateBackupData({ members: [{ id: 1 }, { id: 1 }] })).toThrow(/একাধিকবার/)
  })

  it('অদ্ভুত column নাম বাতিল', () => {
    expect(() => validateBackupData({ members: [{ id: 1, 'name; DROP TABLE': 'x' }] })).toThrow(/column/)
  })
})

describe('describeRestoreResult', () => {
  it('সব সফল হলে সাফল্যের সারসংক্ষেপ', () => {
    const text = describeRestoreResult({
      allOk: true,
      preBackupFileName: 'pre-restore-2027-01-02.json',
      results: [
        { table: 'members', ok: true, rows: 379 },
        { table: 'notes', ok: true, rows: 0, skipped: true },
      ],
    })
    expect(text).toContain('রিস্টোর সফলভাবে সম্পন্ন')
    expect(text).toContain('✓ members: 379টি row')
    expect(text).not.toContain('notes') // skipped টেবিল দেখানো হয় না
    expect(text).toContain('pre-restore-2027-01-02.json')
  })

  it('আংশিক ব্যর্থতায় কোন টেবিল ব্যর্থ তা স্পষ্ট বলে', () => {
    const text = describeRestoreResult({
      allOk: false,
      preBackupFileName: 'pre-restore.json',
      results: [
        { table: 'members', ok: true, rows: 379 },
        { table: 'collections', ok: false, error: 'permission denied' },
      ],
    })
    expect(text).toContain('আংশিক ব্যর্থ')
    expect(text).toContain('✗ collections: রিস্টোর ব্যর্থ (permission denied)')
    expect(text).toContain('✓ members')
  })
})
