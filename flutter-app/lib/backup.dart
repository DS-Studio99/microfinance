// Web src/lib/backupFormat.js + src/lib/backupService.js-এর হুবহু port।
// ফরম্যাট v2: { _meta: { version, created_at, date_dhaka, tables,
// row_counts }, vo_groups: [...], members: [...], ... }
// পুরোনো v1 ফাইলে _meta ছিল না, শুধু টেবিলগুলো ছিল — সেগুলোও restore হয়।
import 'dart:convert';
import 'dart:typed_data';

import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'features/foundation.dart';
import 'logic.dart';

const backupTables = <String>[
  'vo_groups',
  'members',
  'collections',
  'loan_applications',
  'book_collections',
  'notes',
];

const backupVersion = 2;

const _pageSize = 1000;
const _restoreChunkSize = 500;

/// validateBackupData / generateBackupData ব্যর্থ হলে বাংলা বার্তাসহ error।
class BackupException implements Exception {
  final String message;
  const BackupException(this.message);
  @override
  String toString() => message;
}

class BackupValidation {
  final int version;
  final List<String> tables;
  const BackupValidation(this.version, this.tables);
}

class RestoreTableResult {
  final String table;
  final int rows;
  final bool ok;
  final bool skipped;
  final String? error;
  const RestoreTableResult({
    required this.table,
    required this.rows,
    required this.ok,
    this.skipped = false,
    this.error,
  });
}

class RestoreResult {
  final int version;
  final String preBackupFileName;
  final List<RestoreTableResult> results;
  const RestoreResult({
    required this.version,
    required this.preBackupFileName,
    required this.results,
  });
  bool get allOk => results.every((r) => r.ok);
}

/// JS `${value}`-এর মতো string রূপ (undefined/null/সংখ্যা)।
String _jsString(dynamic v, {bool present = true}) {
  if (!present) return 'undefined';
  if (v == null) return 'null';
  if (v is double && v == v.truncateToDouble()) {
    return v.toInt().toString();
  }
  return v.toString();
}

/// Restore-এর আগে backup ফাইল যাচাই। ভুল থাকলে বাংলা বার্তাসহ
/// BackupException ছোড়ে, কোনো ডাটা লেখা হয় না।
/// পুরোনো v1 ফাইল (_meta ছাড়া) গ্রহণযোগ্য। (backupFormat.js হুবহু)
BackupValidation validateBackupData(dynamic backupData) {
  Never fail(String message) =>
      throw BackupException('ব্যাকআপ ফাইলটি সঠিক নয়: $message');

  if (backupData is! Map) {
    fail('ফাইলের গঠন ঠিক নেই (JSON object হতে হবে)।');
  }
  final data = backupData;

  final meta = data['_meta'];
  var version = 1;
  if (data.containsKey('_meta')) {
    if (meta is! Map) {
      fail('_meta অংশটি ঠিক নেই।');
    }
    if (meta['version'] != backupVersion) {
      fail(
        'version ${_jsString(meta['version'], present: meta.containsKey('version'))} '
        'সমর্থিত নয় (সমর্থিত: $backupVersion অথবা পুরোনো ফাইল)।',
      );
    }
    version = backupVersion;
    if (meta.containsKey('tables')) {
      final tables = meta['tables'];
      final unknown = tables is List
          ? tables.where((t) => !backupTables.contains(t)).toList()
          : const <dynamic>[];
      if (tables is! List || unknown.isNotEmpty) {
        fail(
          '_meta-তে অজানা টেবিল আছে: '
          '${unknown.isEmpty ? '(তালিকা ঠিক নেই)' : unknown.map((t) => _jsString(t)).join(', ')}',
        );
      }
    }
  }

  final unknownKeys = data.keys
      .map((k) => k.toString())
      .where((key) => key != '_meta' && !backupTables.contains(key))
      .toList();
  if (unknownKeys.isNotEmpty) {
    fail('অজানা টেবিল/অংশ আছে: ${unknownKeys.join(', ')}');
  }

  final presentTables = backupTables
      .where((table) => data.containsKey(table))
      .toList();
  if (presentTables.isEmpty) {
    fail('কোনো টেবিলের ডাটাই পাওয়া যায়নি।');
  }

  final rowCounts = meta is Map ? meta['row_counts'] : null;
  final columnPattern = RegExp(r'^[a-z_][a-z0-9_]*$');
  for (final table in presentTables) {
    final rows = data[table];
    if (rows is! List) {
      fail('"$table" টেবিলের ডাটা তালিকা (array) নয়।');
    }
    if (rowCounts is Map &&
        rowCounts.containsKey(table) &&
        rowCounts[table] != rows.length) {
      fail(
        '"$table" টেবিলে row সংখ্যা মিলছে না '
        '(ফাইলে লেখা ${_jsString(rowCounts[table])}, আছে ${rows.length}) '
        '— ফাইলটি অসম্পূর্ণ হতে পারে।',
      );
    }
    final seenIds = <dynamic>{};
    for (final row in rows) {
      if (row is! Map) {
        fail('"$table" টেবিলে একটি row ঠিক নেই।');
      }
      for (final column in row.keys) {
        if (!columnPattern.hasMatch(column.toString())) {
          fail('"$table" টেবিলে অজানা ধরনের column আছে: "$column"');
        }
      }
      final id = row['id'];
      if (!row.containsKey('id') || id == null || id == '') {
        fail('"$table" টেবিলে id ছাড়া row আছে — restore করা যাবে না।');
      }
      if (seenIds.contains(id)) {
        fail('"$table" টেবিলে একই id (${_jsString(id)}) একাধিকবার আছে।');
      }
      seenIds.add(id);
    }
  }

  return BackupValidation(version, presentTables);
}

/// Restore-এর ফলাফল ব্যবহারকারীকে দেখানোর মতো বাংলা সারসংক্ষেপ
/// (backupFormat.js হুবহু)।
String describeRestoreResult(RestoreResult restoreResult) {
  final lines = restoreResult.results
      .where((result) => !result.skipped)
      .map(
        (result) => result.ok
            ? '✓ ${result.table}: ${result.rows}টি row রিস্টোর হয়েছে'
            : '✗ ${result.table}: রিস্টোর ব্যর্থ (${result.error})',
      );
  final header = restoreResult.allOk
      ? 'রিস্টোর সফলভাবে সম্পন্ন হয়েছে!'
      : 'রিস্টোর আংশিক ব্যর্থ হয়েছে — নিচে দেখুন কোন টেবিল ব্যর্থ হয়েছে।';
  return [
    header,
    ...lines,
    'রিস্টোরের আগের ডাটা ক্লাউডে "${restoreResult.preBackupFileName}" নামে ব্যাকআপ রাখা আছে।',
  ].join('\n');
}

/// 'HH-MM-SS' Asia/Dhaka সময় — backup ফাইলের নামের জন্য (date.js)।
String dhakaTimeString([DateTime? base]) {
  final d = dhakaNow(base);
  String pad(int n) => n.toString().padLeft(2, '0');
  return '${pad(d.hour)}-${pad(d.minute)}-${pad(d.second)}';
}

String _isoUtcMillis(DateTime t) {
  final u = t.toUtc();
  String pad(int n, [int w = 2]) => n.toString().padLeft(w, '0');
  return '${u.year}-${pad(u.month)}-${pad(u.day)}'
      'T${pad(u.hour)}:${pad(u.minute)}:${pad(u.second)}'
      '.${pad(u.millisecond, 3)}Z';
}

String _errorMessage(Object e) {
  if (e is BackupException) return e.message;
  if (e is PostgrestException) return e.message;
  if (e is StorageException) return e.message;
  return e.toString();
}

/// একটা টেবিলের সব row pagination দিয়ে আনা (1000 করে, id ধরে order)।
Future<List<DbRow>> _fetchAllRows(String table) async {
  final rows = <DbRow>[];
  for (var from = 0; ; from += _pageSize) {
    final List<dynamic> data;
    try {
      data = await db
          .from(table)
          .select('*')
          .order('id', ascending: true)
          .range(from, from + _pageSize - 1);
    } catch (e) {
      throw BackupException(
        '"$table" টেবিলের ডাটা আনা যায়নি: ${_errorMessage(e)}',
      );
    }
    rows.addAll(data.map((e) => Map<String, dynamic>.from(e as Map)));
    if (data.length < _pageSize) break;
  }
  return rows;
}

/// Backup JSON string তৈরি। কোনো টেবিল fail হলে পুরো backup থেমে
/// যাবে (আংশিক backup তৈরি হবে না)।
Future<String> generateBackupData() async {
  final backupData = <String, List<DbRow>>{};
  final rowCounts = <String, int>{};
  for (final table in backupTables) {
    backupData[table] = await _fetchAllRows(table);
    rowCounts[table] = backupData[table]!.length;
  }
  final withMeta = <String, dynamic>{
    '_meta': {
      'version': backupVersion,
      'created_at': _isoUtcMillis(DateTime.now()),
      'date_dhaka': todayDhaka(),
      'tables': [...backupTables],
      'row_counts': rowCounts,
    },
    ...backupData,
  };
  return const JsonEncoder.withIndent('  ').convert(withMeta);
}

/// Supabase Storage bucket 'backups'-এ upload (upsert)।
Future<void> uploadBackupToCloud(String jsonString, String fileName) async {
  await db.storage
      .from('backups')
      .uploadBinary(
        fileName,
        Uint8List.fromList(utf8.encode(jsonString)),
        fileOptions: const FileOptions(
          contentType: 'application/json',
          upsert: true,
        ),
      );
}

/// ক্লাউড ব্যাকআপ তালিকা: শুধু .json, নতুন আগে।
Future<List<FileObject>> getCloudBackups() async {
  final data = await db.storage.from('backups').list();
  final files = data.where((f) => f.name.endsWith('.json')).toList();
  files.sort((a, b) {
    final at = DateTime.tryParse(a.createdAt ?? '');
    final bt = DateTime.tryParse(b.createdAt ?? '');
    if (at == null && bt == null) return 0;
    if (at == null) return 1;
    if (bt == null) return -1;
    return bt.compareTo(at);
  });
  return files;
}

/// ক্লাউড থেকে backup download করে parse করা।
Future<dynamic> fetchCloudBackupData(String fileName) async {
  final bytes = await db.storage.from('backups').download(fileName);
  return jsonDecode(utf8.decode(bytes));
}

/// Restore:
/// - আগে ফাইল যাচাই; ভুল হলে কিছুই লেখা হয় না।
/// - Restore শুরুর আগে বর্তমান ডাটার backup ক্লাউডে তোলা হয়;
///   সেটা fail হলে restore শুরুই হয় না (error ছোড়ে)।
/// - টেবিল ধরে ফলাফল; আংশিক fail হলে allOk=false।
Future<RestoreResult> restoreDataToDB(dynamic backupData) async {
  final validation = validateBackupData(backupData);
  final data = backupData as Map;

  final preBackupFileName =
      'pre_restore_backup_${todayDhaka()}_${dhakaTimeString()}.json';
  final currentBackupJson = await generateBackupData();
  await uploadBackupToCloud(currentBackupJson, preBackupFileName);

  final results = <RestoreTableResult>[];
  for (final table in backupTables) {
    if (!validation.tables.contains(table)) {
      results.add(
        RestoreTableResult(table: table, rows: 0, ok: true, skipped: true),
      );
      continue;
    }
    final rows = (data[table] as List)
        .map((e) => Map<String, dynamic>.from(e as Map))
        .toList();
    if (rows.isEmpty) {
      results.add(
        RestoreTableResult(table: table, rows: 0, ok: true, skipped: true),
      );
      continue;
    }
    String? tableError;
    for (var from = 0; from < rows.length; from += _restoreChunkSize) {
      final end = from + _restoreChunkSize > rows.length
          ? rows.length
          : from + _restoreChunkSize;
      try {
        await db.from(table).upsert(rows.sublist(from, end));
      } catch (e) {
        tableError = _errorMessage(e);
        break;
      }
    }
    if (tableError != null) {
      results.add(
        RestoreTableResult(
          table: table,
          rows: rows.length,
          ok: false,
          error: tableError,
        ),
      );
    } else {
      results.add(
        RestoreTableResult(table: table, rows: rows.length, ok: true),
      );
    }
  }

  return RestoreResult(
    version: validation.version,
    preBackupFileName: preBackupFileName,
    results: results,
  );
}

/// ১০ দিনের পুরোনো backup-এর নাম বাছাই (pure, পরীক্ষাযোগ্য)।
List<String> oldBackupNames(List<FileObject> files, DateTime now) {
  final tenDaysAgo = now.subtract(const Duration(days: 10));
  return files
      .where((f) {
        final created = DateTime.tryParse(f.createdAt ?? '');
        return created != null && created.isBefore(tenDaysAgo);
      })
      .map((f) => f.name)
      .toList();
}

/// পুরোনো backup মুছে ফেলা (শেষ ১০ দিন রাখা হয়)। ব্যর্থ হলেও
/// নীরব — অ্যাপের কাজ আটকায় না (web-এর মতোই)।
Future<void> cleanupOldBackups() async {
  try {
    final files = await getCloudBackups();
    final toDelete = oldBackupNames(files, DateTime.now());
    if (toDelete.isNotEmpty) {
      await db.storage.from('backups').remove(toDelete);
    }
  } catch (_) {
    // web: console.error শুধু
  }
}

/// আজ auto-backup চালানো দরকার কিনা (pure, পরীক্ষাযোগ্য)।
bool shouldRunAutoBackup(String? lastBackupDate, String today) =>
    lastBackupDate != today;

/// প্রতিদিন একবার (Asia/Dhaka দিন ধরে) auto-backup। শুধু admin
/// login-এ ডাকা হয় (App.jsx-এর মতো); যেকোনো ব্যর্থতা নীরব —
/// startup কখনো আটকায়/ক্র্যাশ করে না।
Future<void> runAutoBackupRoutine() async {
  try {
    final todayStr = todayDhaka();
    final prefs = await SharedPreferences.getInstance();
    final lastBackup = prefs.getString('last_auto_backup_date');
    if (shouldRunAutoBackup(lastBackup, todayStr)) {
      final jsonString = await generateBackupData();
      final fileName = 'auto_backup_$todayStr.json';
      await uploadBackupToCloud(jsonString, fileName);
      await cleanupOldBackups();
      await prefs.setString('last_auto_backup_date', todayStr);
    }
  } catch (_) {
    // web: console.error শুধু
  }
}
