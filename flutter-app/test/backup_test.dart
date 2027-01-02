// Web src/lib/__tests__/backupFormat.test.js-এর port + Settings widget
// smoke test। শুধু fake data — live DB/bucket-এ কোনো লেখা হয় না।
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sm_brac_panel/backup.dart';
import 'package:sm_brac_panel/features/foundation.dart';
import 'package:sm_brac_panel/features/settings_screen.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show FileObject;

Map<String, dynamic> validV2() => {
  '_meta': {
    'version': backupVersion,
    'created_at': '2027-01-02T03:00:00.000Z',
    'date_dhaka': '2027-01-02',
    'tables': [...backupTables],
    'row_counts': {
      'vo_groups': 1,
      'members': 2,
      'collections': 0,
      'loan_applications': 0,
      'book_collections': 0,
      'notes': 0,
    },
  },
  'vo_groups': [
    {'id': 'vo-1', 'vo_number': 1},
  ],
  'members': [
    {'id': 'm-1', 'name': 'সদস্য এক'},
    {'id': 'm-2', 'name': 'সদস্য দুই'},
  ],
  'collections': [],
  'loan_applications': [],
  'book_collections': [],
  'notes': [],
};

Matcher throwsBn(String part) => throwsA(
  isA<BackupException>().having((e) => e.message, 'message', contains(part)),
);

void main() {
  group('validateBackupData — গ্রহণযোগ্য ফাইল', () {
    test('সঠিক v2 ফাইল গ্রহণ করে', () {
      final result = validateBackupData(validV2());
      expect(result.version, 2);
      expect(result.tables, backupTables);
    });

    test('পুরোনো v1 ফাইল (_meta ছাড়া) গ্রহণ করে', () {
      final result = validateBackupData({
        'members': [
          {'id': 1},
        ],
        'vo_groups': [],
      });
      expect(result.version, 1);
      expect(result.tables, ['vo_groups', 'members']);
    });
  });

  group('validateBackupData — বাতিল ফাইল', () {
    test('object না হলে বাতিল', () {
      expect(() => validateBackupData(null), throwsBn('সঠিক নয়'));
      expect(() => validateBackupData([]), throwsBn('সঠিক নয়'));
      expect(() => validateBackupData('backup'), throwsBn('সঠিক নয়'));
    });

    test('অজানা টেবিল/অংশ থাকলে বাতিল', () {
      final data = validV2()..['secret_table'] = [];
      expect(() => validateBackupData(data), throwsBn('অজানা'));
    });

    test('_meta-তে অজানা টেবিল থাকলে বাতিল', () {
      final data = validV2();
      (data['_meta'] as Map)['tables'] = ['members', 'hacked'];
      expect(() => validateBackupData(data), throwsBn('অজানা'));
    });

    test('সমর্থিত নয় এমন version বাতিল', () {
      final data = validV2();
      (data['_meta'] as Map)['version'] = 99;
      expect(() => validateBackupData(data), throwsBn('version'));
    });

    test('row সংখ্যা না মিললে বাতিল (অসম্পূর্ণ ফাইল)', () {
      final data = validV2();
      ((data['_meta'] as Map)['row_counts'] as Map)['members'] = 379;
      expect(() => validateBackupData(data), throwsBn('row সংখ্যা মিলছে না'));
    });

    test('টেবিল array না হলে বাতিল', () {
      expect(
        () => validateBackupData({
          'members': {'id': 1},
        }),
        throwsBn('array'),
      );
    });

    test('কোনো টেবিলই না থাকলে বাতিল', () {
      expect(() => validateBackupData({}), throwsBn('কোনো টেবিল'));
    });

    test('id ছাড়া row বাতিল', () {
      expect(
        () => validateBackupData({
          'members': [
            {'name': 'id নেই'},
          ],
        }),
        throwsBn('id ছাড়া'),
      );
      expect(
        () => validateBackupData({
          'members': [
            {'id': ''},
          ],
        }),
        throwsBn('id ছাড়া'),
      );
      expect(
        () => validateBackupData({
          'members': [
            {'id': null},
          ],
        }),
        throwsBn('id ছাড়া'),
      );
    });

    test('একই id দুইবার থাকলে বাতিল', () {
      expect(
        () => validateBackupData({
          'members': [
            {'id': 1},
            {'id': 1},
          ],
        }),
        throwsBn('একাধিকবার'),
      );
    });

    test('অদ্ভুত column নাম বাতিল', () {
      expect(
        () => validateBackupData({
          'members': [
            {'id': 1, 'name; DROP TABLE': 'x'},
          ],
        }),
        throwsBn('column'),
      );
    });
  });

  group('describeRestoreResult', () {
    test('সব সফল হলে সাফল্যের সারসংক্ষেপ', () {
      final text = describeRestoreResult(
        const RestoreResult(
          version: 2,
          preBackupFileName: 'pre-restore-2027-01-02.json',
          results: [
            RestoreTableResult(table: 'members', ok: true, rows: 379),
            RestoreTableResult(
              table: 'notes',
              ok: true,
              rows: 0,
              skipped: true,
            ),
          ],
        ),
      );
      expect(text, contains('রিস্টোর সফলভাবে সম্পন্ন'));
      expect(text, contains('✓ members: 379টি row'));
      expect(text, isNot(contains('notes'))); // skipped টেবিল দেখানো হয় না
      expect(text, contains('pre-restore-2027-01-02.json'));
    });

    test('আংশিক ব্যর্থতায় কোন টেবিল ব্যর্থ তা স্পষ্ট বলে', () {
      final text = describeRestoreResult(
        const RestoreResult(
          version: 2,
          preBackupFileName: 'pre-restore.json',
          results: [
            RestoreTableResult(table: 'members', ok: true, rows: 379),
            RestoreTableResult(
              table: 'collections',
              ok: false,
              rows: 5,
              error: 'permission denied',
            ),
          ],
        ),
      );
      expect(text, contains('আংশিক ব্যর্থ'));
      expect(
        text,
        contains('✗ collections: রিস্টোর ব্যর্থ (permission denied)'),
      );
      expect(text, contains('✓ members'));
    });
  });

  group('auto-backup সিদ্ধান্ত (pure)', () {
    test('আজ backup না হলে চালাবে, হলে চালাবে না', () {
      expect(shouldRunAutoBackup(null, '2027-01-02'), isTrue);
      expect(shouldRunAutoBackup('2027-01-01', '2027-01-02'), isTrue);
      expect(shouldRunAutoBackup('2027-01-02', '2027-01-02'), isFalse);
    });

    test('১০ দিনের পুরোনো backup-ই শুধু মুছতে বাছাই হয়', () {
      FileObject f(String name, String created) => FileObject(
        name: name,
        bucketId: 'backups',
        owner: null,
        id: name,
        updatedAt: created,
        createdAt: created,
        lastAccessedAt: null,
        metadata: const {'size': 1024},
        buckets: null,
      );
      final now = DateTime.utc(2027, 1, 20, 12);
      final names = oldBackupNames([
        f('auto_backup_2027-01-19.json', '2027-01-19T03:00:00.000Z'),
        f('auto_backup_2027-01-05.json', '2027-01-05T03:00:00.000Z'),
        f('manual.json', '2026-12-01T03:00:00.000Z'),
      ], now);
      expect(names, ['auto_backup_2027-01-05.json', 'manual.json']);
    });

    test('dhakaTimeString Asia/Dhaka সময় দেয়', () {
      // 2027-01-02 20:30:45 UTC = ঢাকায় পরদিন 02:30:45
      expect(dhakaTimeString(DateTime.utc(2027, 1, 2, 20, 30, 45)), '02-30-45');
    });
  });

  group('SettingsScreen (fake data)', () {
    AppData fake({String role = 'admin'}) => AppData()
      ..role = role
      ..userId = 'u1'
      ..email = 'admin@example.com'
      ..allowOwnEdit = true
      ..allowOwnDelete = false;

    Future<void> pumpSettings(WidgetTester tester, AppData data) async {
      await tester.pumpWidget(
        MaterialApp(
          home: SettingsScreen(data: data, onRefresh: () async => null),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));
    }

    testWidgets('admin: অ্যাকাউন্ট, toggle, ব্যাকআপ কার্ড, version দেখায়', (
      tester,
    ) async {
      await pumpSettings(tester, fake());
      expect(find.text('সেটিংস'), findsWidgets);
      expect(find.text('অ্যাডমিন অ্যাকাউন্ট'), findsOneWidget);
      expect(find.text('admin@example.com'), findsOneWidget);
      expect(find.text('নিজের ডাটা এডিট করতে পারব'), findsOneWidget);
      expect(find.text('চালু আছে'), findsOneWidget);
      expect(find.text('বন্ধ আছে'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('SM BRAC PANEL · সংস্করণ v1.1.2'),
        300,
      );
      expect(find.text('শুধু অ্যাডমিন'), findsOneWidget);
      expect(find.text('ম্যানুয়াল ব্যাকআপ ডাউনলোড করুন'), findsOneWidget);
      expect(find.text('কোনো ক্লাউড ব্যাকআপ পাওয়া যায়নি।'), findsOneWidget);
      expect(find.text('SM BRAC PANEL · সংস্করণ v1.1.2'), findsOneWidget);
    });

    testWidgets('staff: ব্যাকআপ বাটনে admin-only বার্তা', (tester) async {
      await pumpSettings(tester, fake(role: 'staff'));
      expect(find.text('স্টাফ অ্যাকাউন্ট'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('ম্যানুয়াল ব্যাকআপ ডাউনলোড করুন'),
        300,
      );
      await tester.tap(find.text('ম্যানুয়াল ব্যাকআপ ডাউনলোড করুন'));
      await tester.pump();
      expect(find.text('শুধু admin ব্যাকআপ নিতে পারবেন।'), findsOneWidget);
    });
  });
}
