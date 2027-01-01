// Backup ফাইলের ফরম্যাট ও যাচাই — pure function, Supabase ছাড়াই পরীক্ষা করা যায়।
// ফরম্যাট v2: { _meta: { version, created_at, date_dhaka, tables, row_counts },
//               vo_groups: [...], members: [...], ... }
// পুরোনো v1 ফাইলে _meta ছিল না, শুধু টেবিলগুলো ছিল — সেগুলোও restore হয়।

export const BACKUP_TABLES = [
  'vo_groups',
  'members',
  'collections',
  'loan_applications',
  'book_collections',
  'notes',
]

export const BACKUP_VERSION = 2

// Restore-এর আগে backup ফাইল যাচাই। ভুল থাকলে বাংলা বার্তাসহ Error ছোড়ে,
// কোনো ডাটা লেখা হয় না। পুরোনো v1 ফাইল (_meta ছাড়া) গ্রহণযোগ্য।
export const validateBackupData = (backupData) => {
  const fail = (message) => {
    throw new Error(`ব্যাকআপ ফাইলটি সঠিক নয়: ${message}`)
  }

  if (!backupData || typeof backupData !== 'object' || Array.isArray(backupData)) {
    fail('ফাইলের গঠন ঠিক নেই (JSON object হতে হবে)।')
  }

  const meta = backupData._meta
  let version = 1
  if (meta !== undefined) {
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
      fail('_meta অংশটি ঠিক নেই।')
    }
    if (meta.version !== BACKUP_VERSION) {
      fail(`version ${meta.version} সমর্থিত নয় (সমর্থিত: ${BACKUP_VERSION} অথবা পুরোনো ফাইল)।`)
    }
    version = meta.version
    if (meta.tables !== undefined) {
      const unknown = (Array.isArray(meta.tables) ? meta.tables : [])
        .filter((table) => !BACKUP_TABLES.includes(table))
      if (!Array.isArray(meta.tables) || unknown.length > 0) {
        fail(`_meta-তে অজানা টেবিল আছে: ${unknown.join(', ') || '(তালিকা ঠিক নেই)'}`)
      }
    }
  }

  const unknownKeys = Object.keys(backupData)
    .filter((key) => key !== '_meta' && !BACKUP_TABLES.includes(key))
  if (unknownKeys.length > 0) {
    fail(`অজানা টেবিল/অংশ আছে: ${unknownKeys.join(', ')}`)
  }

  const presentTables = BACKUP_TABLES.filter((table) => table in backupData)
  if (presentTables.length === 0) {
    fail('কোনো টেবিলের ডাটাই পাওয়া যায়নি।')
  }

  for (const table of presentTables) {
    const rows = backupData[table]
    if (!Array.isArray(rows)) {
      fail(`"${table}" টেবিলের ডাটা তালিকা (array) নয়।`)
    }
    if (meta?.row_counts && table in meta.row_counts && meta.row_counts[table] !== rows.length) {
      fail(`"${table}" টেবিলে row সংখ্যা মিলছে না (ফাইলে লেখা ${meta.row_counts[table]}, আছে ${rows.length}) — ফাইলটি অসম্পূর্ণ হতে পারে।`)
    }
    const seenIds = new Set()
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        fail(`"${table}" টেবিলে একটি row ঠিক নেই।`)
      }
      for (const column of Object.keys(row)) {
        if (!/^[a-z_][a-z0-9_]*$/.test(column)) {
          fail(`"${table}" টেবিলে অজানা ধরনের column আছে: "${column}"`)
        }
      }
      if (row.id === undefined || row.id === null || row.id === '') {
        fail(`"${table}" টেবিলে id ছাড়া row আছে — restore করা যাবে না।`)
      }
      if (seenIds.has(row.id)) {
        fail(`"${table}" টেবিলে একই id (${row.id}) একাধিকবার আছে।`)
      }
      seenIds.add(row.id)
    }
  }

  return { version, tables: presentTables }
}

// Restore-এর ফলাফল ব্যবহারকারীকে দেখানোর মতো বাংলা সারসংক্ষেপ
export const describeRestoreResult = (restoreResult) => {
  const lines = restoreResult.results
    .filter((result) => !result.skipped)
    .map((result) => (result.ok
      ? `✓ ${result.table}: ${result.rows}টি row রিস্টোর হয়েছে`
      : `✗ ${result.table}: রিস্টোর ব্যর্থ (${result.error})`))
  const header = restoreResult.allOk
    ? 'রিস্টোর সফলভাবে সম্পন্ন হয়েছে!'
    : 'রিস্টোর আংশিক ব্যর্থ হয়েছে — নিচে দেখুন কোন টেবিল ব্যর্থ হয়েছে।'
  return [
    header,
    ...lines,
    `রিস্টোরের আগের ডাটা ক্লাউডে "${restoreResult.preBackupFileName}" নামে ব্যাকআপ রাখা আছে।`,
  ].join('\n')
}
