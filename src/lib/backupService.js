import { supabase } from './supabase'
import { todayDhaka, dhakaTimeString } from './date'
import { BACKUP_TABLES, BACKUP_VERSION, validateBackupData } from './backupFormat'

export { BACKUP_TABLES, BACKUP_VERSION, validateBackupData, describeRestoreResult } from './backupFormat'

// Backup/restore-এর একমাত্র জায়গা (ধাপ ২): Settings page-ও এখানকার
// function-ই ব্যবহার করে, আলাদা duplicate code নেই।
//
// Backup ফাইল ফরম্যাট v2:
//   { _meta: { version: 2, created_at, date_dhaka, tables, row_counts },
//     vo_groups: [...], members: [...], ... }
// টেবিলগুলো top-level-এই থাকে, তাই পুরোনো (v1, _meta ছাড়া) backup ফাইলও
// restore হয়, আর v2 ফাইল পুরোনো অ্যাপেও restore হতো (_meta উপেক্ষা করে)।

const PAGE_SIZE = 1000
const RESTORE_CHUNK_SIZE = 500

// একটা টেবিলের সব row pagination দিয়ে আনা। PostgREST-এর default সীমা
// (সাধারণত 1000 row) পেরোলেও কোনো row বাদ পড়বে না। id ধরে order করা
// হয় যাতে page-এর সীমানায় row বাদ/দ্বিগুণ না হয়।
const fetchAllRows = async (table) => {
  const rows = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) {
      throw new Error(`"${table}" টেবিলের ডাটা আনা যায়নি: ${error.message}`)
    }
    rows.push(...(data || []))
    if (!data || data.length < PAGE_SIZE) break
  }
  return rows
}

// 1. Generate Backup JSON String
// কোনো টেবিল fail হলে পুরো backup থেমে যাবে (আংশিক backup তৈরি হবে না)।
export const generateBackupData = async () => {
  const backupData = {}
  const rowCounts = {}

  for (const table of BACKUP_TABLES) {
    backupData[table] = await fetchAllRows(table)
    rowCounts[table] = backupData[table].length
  }

  const withMeta = {
    _meta: {
      version: BACKUP_VERSION,
      created_at: new Date().toISOString(),
      date_dhaka: todayDhaka(),
      tables: [...BACKUP_TABLES],
      row_counts: rowCounts,
    },
    ...backupData,
  }
  return JSON.stringify(withMeta, null, 2)
}

// 2. Upload to Supabase Storage Bucket 'backups'
export const uploadBackupToCloud = async (jsonString, fileName) => {
  const { data, error } = await supabase.storage
    .from('backups')
    .upload(fileName, jsonString, {
      contentType: 'application/json',
      upsert: true
    })
  if (error) throw error
  return data
}

// 3. List Backups
export const getCloudBackups = async () => {
  const { data, error } = await supabase.storage.from('backups').list()
  if (error) throw error
  return data.filter(file => file.name.endsWith('.json')).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

// 4. Download and Parse Backup from Cloud
export const fetchCloudBackupData = async (fileName) => {
  const { data, error } = await supabase.storage.from('backups').download(fileName)
  if (error) throw error
  const text = await data.text()
  return JSON.parse(text)
}

// 5. Restore Backup Data to DB
// - আগে ফাইল যাচাই; ভুল হলে কিছুই লেখা হয় না।
// - Restore শুরুর আগে বর্তমান ডাটার auto-backup ক্লাউডে তোলা হয়;
//   সেটা fail হলে restore শুরুই হয় না।
// - টেবিল ধরে ফলাফল ফেরত দেয়; আংশিক fail হলে allOk=false এবং কোন
//   টেবিল কেন fail করেছে তা results-এ থাকে ("সফল" বলে চালানো হয় না)।
export const restoreDataToDB = async (backupData) => {
  const { version, tables } = validateBackupData(backupData)

  const preBackupFileName = `pre_restore_backup_${todayDhaka()}_${dhakaTimeString()}.json`
  const currentBackupJson = await generateBackupData()
  await uploadBackupToCloud(currentBackupJson, preBackupFileName)

  const results = []
  for (const table of BACKUP_TABLES) {
    if (!tables.includes(table)) {
      results.push({ table, rows: 0, ok: true, skipped: true })
      continue
    }
    const rows = backupData[table]
    if (rows.length === 0) {
      results.push({ table, rows: 0, ok: true, skipped: true })
      continue
    }
    let tableError = null
    for (let from = 0; from < rows.length; from += RESTORE_CHUNK_SIZE) {
      const chunk = rows.slice(from, from + RESTORE_CHUNK_SIZE)
      const { error } = await supabase.from(table).upsert(chunk)
      if (error) {
        tableError = error
        break
      }
    }
    if (tableError) {
      console.error(`Error restoring ${table}:`, tableError)
      results.push({ table, rows: rows.length, ok: false, error: tableError.message })
    } else {
      results.push({ table, rows: rows.length, ok: true })
    }
  }

  return {
    version,
    preBackupFileName,
    results,
    allOk: results.every((result) => result.ok),
  }
}

// 6. Delete Old Backups (Keep only last 10 days)
export const cleanupOldBackups = async () => {
  try {
    const files = await getCloudBackups()
    const tenDaysAgo = new Date()
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10)

    const filesToDelete = files
      .filter(file => new Date(file.created_at) < tenDaysAgo)
      .map(file => file.name)

    if (filesToDelete.length > 0) {
      await supabase.storage.from('backups').remove(filesToDelete)
      console.log('Cleaned up old backups:', filesToDelete)
    }
  } catch (err) {
    console.error('Failed to cleanup old backups', err)
  }
}

// 7. Auto Backup Routine (Runs Once a Day, Asia/Dhaka দিন ধরে)
// App.jsx session/auth initialize শেষ হওয়ার পরেই এটি ডাকে।
export const runAutoBackupRoutine = async () => {
  try {
    const todayStr = todayDhaka()
    const lastBackup = localStorage.getItem('last_auto_backup_date')

    if (lastBackup !== todayStr) {
      console.log('Starting daily auto backup...')
      const jsonString = await generateBackupData()
      const fileName = `auto_backup_${todayStr}.json`

      await uploadBackupToCloud(jsonString, fileName)
      await cleanupOldBackups()

      localStorage.setItem('last_auto_backup_date', todayStr)
      console.log('Auto backup completed successfully!')
    }
  } catch (err) {
    console.error('Auto backup failed', err)
  }
}
