// Web app-এর হিসাব হুবহু port করা হয়েছে:
// src/lib/date.js, src/lib/kisti.js, src/hooks/useVOGroups.js (dashboard stats)।
// নিয়ম বদলালে web ও Flutter দুই জায়গাতেই বদলাতে হবে।

typedef DbRow = Map<String, dynamic>;

num numOf(dynamic v) {
  if (v == null) return 0;
  if (v is num) return v;
  return num.tryParse(v.toString()) ?? 0;
}

bool boolOf(dynamic v) => v == true;

// ── Asia/Dhaka তারিখ (UTC+6, DST নেই) ──────────────────────────────
DateTime dhakaNow([DateTime? base]) =>
    (base ?? DateTime.now()).toUtc().add(const Duration(hours: 6));

String _pad2(int n) => n.toString().padLeft(2, '0');

String dateStringOf(DateTime d) =>
    '${d.year}-${_pad2(d.month)}-${_pad2(d.day)}';

String todayDhaka([DateTime? base]) => dateStringOf(dhakaNow(base));

String dhakaDatePlusDays(int days, [DateTime? base]) {
  final d = dhakaNow(base);
  return dateStringOf(DateTime.utc(d.year, d.month, d.day + days));
}

int currentYearDhaka([DateTime? base]) => dhakaNow(base).year;

String currentYearMonthDhaka([DateTime? base]) {
  final d = dhakaNow(base);
  return '${d.year}-${_pad2(d.month)}';
}

int dhakaHour([DateTime? base]) => dhakaNow(base).hour;

const _bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

String bengaliDigits(Object value) => value
    .toString()
    .replaceAllMapped(RegExp(r'[0-9]'), (m) => _bnDigits[int.parse(m[0]!)]);

/// bn-BD ধাঁচে টাকা: ১,২৩,৪৫৬ ৳ (ভারতীয়/বাংলা grouping)
String formatMoney(num amount) {
  if (amount == 0) return '—';
  final neg = amount < 0;
  var s = amount.abs().round().toString();
  if (s.length > 3) {
    final last3 = s.substring(s.length - 3);
    var rest = s.substring(0, s.length - 3);
    final parts = <String>[];
    while (rest.length > 2) {
      parts.insert(0, rest.substring(rest.length - 2));
      rest = rest.substring(0, rest.length - 2);
    }
    if (rest.isNotEmpty) parts.insert(0, rest);
    s = '${parts.join(',')},$last3';
  }
  return '${neg ? '-' : ''}${bengaliDigits(s)} ৳';
}

const _bnWeekdays = [
  'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার', 'রবিবার'
];
const _bnMonths = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];

String bengaliDateLine([DateTime? base]) {
  final d = dhakaNow(base);
  return '${_bnWeekdays[d.weekday - 1]}, ${bengaliDigits(d.day)} '
      '${_bnMonths[d.month - 1]} ${bengaliDigits(d.year)}';
}

String greetingDhaka([DateTime? base]) {
  final h = dhakaHour(base);
  if (h < 12) return 'শুভ সকাল';
  if (h < 17) return 'শুভ বিকেল';
  return 'শুভ সন্ধ্যা';
}

// ── কিস্তি হিসাব (kisti.js হুবহু) ───────────────────────────────────
String addMonthsToDate(DateTime baseDate, int monthsToAdd) {
  final day = baseDate.day;
  final first = DateTime.utc(baseDate.year, baseDate.month + monthsToAdd, 1);
  final maxDays = DateTime.utc(first.year, first.month + 1, 0).day;
  final d = DateTime.utc(first.year, first.month, day < maxDays ? day : maxDays);
  return dateStringOf(d);
}

DateTime? parseDisbursementDate(dynamic dateStr) {
  if (dateStr == null) return null;
  final clean = dateStr.toString().split('T')[0].split(' ')[0].trim();
  int? y, m, d;
  List<String>? p;
  if (clean.contains('-')) {
    p = clean.split('-');
  } else if (clean.contains('/')) {
    p = clean.split('/');
  }
  if (p != null && p.length == 3) {
    if (p[0].length == 4) {
      y = int.tryParse(p[0]);
      m = int.tryParse(p[1]);
      d = int.tryParse(p[2]);
    } else if (p[2].length == 4) {
      y = int.tryParse(p[2]);
      m = int.tryParse(p[1]);
      d = int.tryParse(p[0]);
    }
  }
  if (y == null || m == null || d == null || y == 0 || m == 0 || d == 0) {
    return DateTime.tryParse(dateStr.toString());
  }
  return DateTime.utc(y, m, d);
}

/// তারিখ-ভিত্তিক: আজ (0) / আগামীকাল (1) / ৭ দিন পর (7)
List<DbRow> selectDateKistiMembers(List<DbRow> data, int offsetDays,
    [DateTime? base]) {
  final target = dhakaDatePlusDays(offsetDays, base);
  return data
      .where((m) =>
          m['loan_payment_date'] == target ||
          m['expected_payment_date'] == target)
      .toList();
}

/// ক্রম-ভিত্তিক: বিতরণ + months মাস চলতি মাসে, এই মাসে পরিশোধ হয়নি
List<DbRow> selectInstallmentKistiMembers(List<DbRow> data, int months,
    [DateTime? base]) {
  final currentYM = currentYearMonthDhaka(base);
  final list = <DbRow>[];
  for (final m in data) {
    if (m['loan_disbursement_date'] == null) continue;
    if (m['loan_cleared_date'] != null) continue;
    final d = parseDisbursementDate(m['loan_disbursement_date']);
    if (d == null) continue;
    final kistiDate = addMonthsToDate(d, months);
    if (kistiDate.startsWith(currentYM)) {
      final lastPaid = m['last_paid_date']?.toString();
      final paidThisMonth = lastPaid != null && lastPaid.startsWith(currentYM);
      if (!paidThisMonth) list.add(m);
    }
  }
  return list;
}

class CurrentYearResult {
  final List<DbRow> members;
  final int totalCount;
  const CurrentYearResult(this.members, this.totalCount);
}

CurrentYearResult selectCurrentYearKisti(List<DbRow> data, [DateTime? base]) {
  final currentYM = currentYearMonthDhaka(base);
  final currentYear = currentYearDhaka(base);
  final list = <DbRow>[];
  var total = 0;
  for (final m in data) {
    if (m['loan_disbursement_date'] == null) continue;
    if (m['loan_cleared_date'] != null) continue;
    final d = parseDisbursementDate(m['loan_disbursement_date']);
    if (d == null || d.year != currentYear) continue;
    var count = 0;
    for (var i = 1; i <= 12; i++) {
      final kistiDate = addMonthsToDate(d, i);
      final kistiYM = kistiDate.substring(0, 7);
      if (kistiYM.compareTo(currentYM) > 0) break;
      if (int.parse(kistiDate.substring(0, 4)) == currentYear) {
        final lastPaid = m['last_paid_date']?.toString();
        final paid = lastPaid != null && lastPaid.startsWith(kistiYM);
        if (!paid) count++;
      }
    }
    if (count > 0) {
      list.add(m);
      total += count;
    }
  }
  return CurrentYearResult(list, total);
}

// ── Dashboard stats (useDashboardStats হুবহু) ───────────────────────
class DashboardStats {
  int totalMembers = 0;
  int totalVOs = 0;
  int todayPayments = 0;
  int tomorrowPayments = 0;
  int nextWeekPayments = 0;
  int todayConfirmed = 0;
  int tomorrowConfirmed = 0;
  int nextWeekConfirmed = 0;
  int dueMembers = 0;
  int latePayers = 0;
  num totalDueAmount = 0;
  int pendingCollections = 0;
  int totalLoanApplications = 0;
  int runningBooks = 0;
  int totalNotes = 0;
  int unwrittenKhata = 0;
  int firstKistiCount = 0;
  int secondKistiCount = 0;
  int lastKistiCount = 0;
  int totalCurrentYearKistiCount = 0;
  int currentYearKistiMembers = 0;
  int currentYear = currentYearDhaka();
  int todayLoanCount = 0;
  num todayLoanAmount = 0;
  int tomorrowLoanCount = 0;
  num tomorrowLoanAmount = 0;
  int todaySavingsCount = 0;
  num todaySavingsAmount = 0;
  int tomorrowSavingsCount = 0;
  num tomorrowSavingsAmount = 0;
}

/// disabled VO বাদ দিয়ে সক্রিয় সদস্য (web-এর মতোই)
List<DbRow> activeMembersOf(List<DbRow> members, List<DbRow> voGroups) {
  final disabled = voGroups
      .where((vo) => boolOf(vo['is_disabled']))
      .map((vo) => numOf(vo['vo_number']).toInt())
      .toSet();
  return members
      .where((m) => !disabled.contains(numOf(m['vo_number']).toInt()))
      .toList();
}

DashboardStats computeStats({
  required List<DbRow> members,
  required List<DbRow> voGroups,
  required List<DbRow> pendingLoanApps,
  int pendingCollections = 0,
  int runningBooks = 0,
  int totalNotes = 0,
  int unwrittenKhata = 0,
  DateTime? base,
}) {
  final s = DashboardStats();
  final today = todayDhaka(base);
  final tomorrow = dhakaDatePlusDays(1, base);
  s.currentYear = currentYearDhaka(base);

  final active = activeMembersOf(members, voGroups);
  final activeKisti =
      active.where((m) => m['loan_cleared_date'] == null).toList();

  List<DbRow> paymentsOn(String date) => activeKisti
      .where((m) =>
          m['loan_payment_date'] == date || m['expected_payment_date'] == date)
      .toList();

  final todayList = paymentsOn(today);
  final tomorrowList = paymentsOn(tomorrow);
  final nextWeekList = paymentsOn(dhakaDatePlusDays(7, base));

  for (final app in pendingLoanApps) {
    final isSavings = app['application_type'] == 'savings';
    if (app['disbursement_date'] == today) {
      if (isSavings) {
        s.todaySavingsCount++;
        s.todaySavingsAmount += numOf(app['loan_amount']);
      } else {
        s.todayLoanCount++;
        s.todayLoanAmount += numOf(app['loan_amount']);
      }
    } else if (app['disbursement_date'] == tomorrow) {
      if (isSavings) {
        s.tomorrowSavingsCount++;
        s.tomorrowSavingsAmount += numOf(app['loan_amount']);
      } else {
        s.tomorrowLoanCount++;
        s.tomorrowLoanAmount += numOf(app['loan_amount']);
      }
    }
  }

  final cy = selectCurrentYearKisti(active, base);

  s
    ..totalMembers = active.length
    ..totalVOs = voGroups.where((vo) => !boolOf(vo['is_disabled'])).length
    ..todayPayments = todayList.length
    ..tomorrowPayments = tomorrowList.length
    ..nextWeekPayments = nextWeekList.length
    ..todayConfirmed =
        todayList.where((m) => boolOf(m['is_confirmed'])).length
    ..tomorrowConfirmed =
        tomorrowList.where((m) => boolOf(m['is_confirmed'])).length
    ..nextWeekConfirmed =
        nextWeekList.where((m) => boolOf(m['is_confirmed'])).length
    ..dueMembers = active.where((m) => boolOf(m['is_due'])).length
    ..latePayers = active.where((m) => boolOf(m['is_late_payer'])).length
    ..totalDueAmount = active
        .where((m) => numOf(m['extra_amount']) > 0)
        .fold<num>(0, (sum, m) => sum + numOf(m['extra_amount']))
    ..pendingCollections = pendingCollections
    ..totalLoanApplications = pendingLoanApps.length
    ..runningBooks = runningBooks
    ..totalNotes = totalNotes
    ..unwrittenKhata = unwrittenKhata
    ..firstKistiCount = selectInstallmentKistiMembers(active, 1, base).length
    ..secondKistiCount = selectInstallmentKistiMembers(active, 2, base).length
    ..lastKistiCount = selectInstallmentKistiMembers(active, 12, base).length
    ..totalCurrentYearKistiCount = cy.totalCount
    ..currentYearKistiMembers = cy.members.length;
  return s;
}

/// মাসিক কিস্তি = ঋণের ১০% (MemberCard-এর মতোই)
num monthlyKisti(DbRow m) => numOf(m['loan_amount']) * 0.1;

// ── Phase A: ownership (authStore.js canEditRow/canDeleteRow হুবহু) ──
bool canEditRow({
  required String? role,
  required String? userId,
  required bool allowOwnEdit,
  required DbRow row,
}) =>
    role == 'admin' ||
    (userId != null && row['owner_id'] == userId && allowOwnEdit);

bool canDeleteRow({
  required String? role,
  required String? userId,
  required bool allowOwnDelete,
  required DbRow row,
}) =>
    role == 'admin' ||
    (userId != null && row['owner_id'] == userId && allowOwnDelete);

// ── memberFormat.js ─────────────────────────────────────────────────
const _bnMonthsShort = [
  'জানু',
  'ফেব',
  'মার্চ',
  'এপ্রি',
  'মে',
  'জুন',
  'জুলাই',
  'আগ',
  'সেপ',
  'অক্টো',
  'নভে',
  'ডিসে',
];

/// bn-BD short date: ২ জানু ২০২৭ (formatDate-এর native রূপ)
String formatDateBn(dynamic dateStr) {
  if (dateStr == null || dateStr.toString().isEmpty) return '—';
  final clean = dateStr.toString().split('T')[0].split(' ')[0].trim();
  final p = clean.split('-');
  if (p.length != 3 || p[0].length != 4) return bengaliDigits(clean);
  final m = int.tryParse(p[1]);
  final d = int.tryParse(p[2]);
  if (m == null || d == null || m < 1 || m > 12) return bengaliDigits(clean);
  return '${bengaliDigits(d)} ${_bnMonthsShort[m - 1]} ${bengaliDigits(p[0])}';
}

/// getDaysOverdue হুবহু: Dhaka ক্যালেন্ডার-তারিখের পার্থক্য, >0 হলে দিন
int? daysOverdue(dynamic date, [DateTime? base]) {
  if (date == null) return null;
  int? dayNumber(String s) {
    final p = s.split('T')[0].split('-');
    if (p.length != 3) return null;
    final y = int.tryParse(p[0]),
        m = int.tryParse(p[1]),
        d = int.tryParse(p[2]);
    if (y == null || m == null || d == null) return null;
    return DateTime.utc(y, m, d).millisecondsSinceEpoch ~/ 86400000;
  }

  final a = dayNumber(todayDhaka(base));
  final b = dayNumber(date.toString());
  if (a == null || b == null) return null;
  final diff = a - b;
  return diff > 0 ? diff : null;
}

/// MemberCard intlPhone হুবহু
String intlPhone(dynamic phone) {
  if (phone == null) return '';
  final digits = phone.toString().replaceAll(RegExp(r'\D'), '');
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0')) return '880${digits.substring(1)}';
  return '880$digits';
}

// ── কিস্তি report বাড়তি হিসাব ───────────────────────────────────────
/// ক্রম-ভিত্তিক রিপোর্টে badge-এর তারিখ (বিতরণ + months মাস)
String? installmentKistiDate(DbRow m, int months) {
  final d = parseDisbursementDate(m['loan_disbursement_date']);
  if (d == null) return null;
  return addMonthsToDate(d, months);
}

/// চলতি বছরের রিপোর্টে একজন সদস্যের অপরিশোধিত কিস্তির সংখ্যা
int currentYearCountOf(DbRow m, [DateTime? base]) {
  if (m['loan_disbursement_date'] == null || m['loan_cleared_date'] != null) {
    return 0;
  }
  final d = parseDisbursementDate(m['loan_disbursement_date']);
  final currentYear = currentYearDhaka(base);
  if (d == null || d.year != currentYear) return 0;
  final currentYM = currentYearMonthDhaka(base);
  var count = 0;
  for (var i = 1; i <= 12; i++) {
    final kistiDate = addMonthsToDate(d, i);
    final kistiYM = kistiDate.substring(0, 7);
    if (kistiYM.compareTo(currentYM) > 0) break;
    if (int.parse(kistiDate.substring(0, 4)) == currentYear) {
      final lastPaid = m['last_paid_date']?.toString();
      if (lastPaid == null || !lastPaid.startsWith(kistiYM)) count++;
    }
  }
  return count;
}

/// VO অনুযায়ী group; byCountDesc হলে সদস্য-সংখ্যা বেশি আগে
/// (date/due/late রিপোর্ট), নইলে VO নম্বর অনুযায়ী (installment রিপোর্ট)।
List<(int, List<DbRow>)> groupMembersByVo(
  List<DbRow> members, {
  bool byCountDesc = false,
}) {
  final map = <int, List<DbRow>>{};
  for (final m in members) {
    map.putIfAbsent(numOf(m['vo_number']).toInt(), () => []).add(m);
  }
  final entries = map.entries.map((e) => (e.key, e.value)).toList();
  if (byCountDesc) {
    entries.sort((a, b) => b.$2.length.compareTo(a.$2.length));
  } else {
    entries.sort((a, b) => a.$1.compareTo(b.$1));
  }
  return entries;
}

num sumExtraAmount(List<DbRow> members) =>
    members.fold<num>(0, (sum, m) => sum + numOf(m['extra_amount']));

// ── সদস্য filter (AllMembersPage / VODetailPage হুবহু) ───────────────
bool memberSearchMatch(DbRow m, String query) {
  if (query.isEmpty) return true;
  final q = query.toLowerCase();
  return (m['full_name']?.toString().toLowerCase().contains(q) ?? false) ||
      (m['phone_number']?.toString().contains(query) ?? false);
}

/// filterDue: '' | 'due' | 'clear' | 'paid_today' (শেষটি শুধু VO detail)
/// filterCalled: '' | 'called' | 'not-called'
List<DbRow> filterMembers(
  List<DbRow> members, {
  String query = '',
  int? voNumber,
  String filterDue = '',
  String filterCalled = '',
  DateTime? base,
}) {
  final today = todayDhaka(base);
  return members.where((m) {
    if (!memberSearchMatch(m, query)) return false;
    if (voNumber != null && numOf(m['vo_number']).toInt() != voNumber) {
      return false;
    }
    if (filterDue == 'due' && !boolOf(m['is_due'])) return false;
    if (filterDue == 'clear' && boolOf(m['is_due'])) return false;
    if (filterDue == 'paid_today' && m['last_paid_date'] != today) {
      return false;
    }
    if (filterCalled == 'called' && !boolOf(m['is_called'])) return false;
    if (filterCalled == 'not-called' && boolOf(m['is_called'])) return false;
    return true;
  }).toList();
}

/// VO detail-এর সাজানো: member_number numeric ক্রমে (localeCompare numeric)
int compareMemberNumber(DbRow a, DbRow b) {
  final na = (a['member_number'] ?? '').toString();
  final nb = (b['member_number'] ?? '').toString();
  final ia = int.tryParse(na), ib = int.tryParse(nb);
  if (ia != null && ib != null) return ia.compareTo(ib);
  return na.toLowerCase().compareTo(nb.toLowerCase());
}

// ── VO stats (useVOStats হুবহু) ──────────────────────────────────────
class VoStats {
  final int totalMembers;
  final int calledMembers;
  final int todayPayments;
  final int dueMembers;
  const VoStats(
    this.totalMembers,
    this.calledMembers,
    this.todayPayments,
    this.dueMembers,
  );
}

VoStats voStatsOf(List<DbRow> members, int voNumber, [DateTime? base]) {
  final today = todayDhaka(base);
  final inVo = members
      .where((m) => numOf(m['vo_number']).toInt() == voNumber)
      .toList();
  return VoStats(
    inVo.length,
    inVo.where((m) => boolOf(m['is_called'])).length,
    inVo
        .where(
          (m) =>
              m['loan_cleared_date'] == null &&
              (m['loan_payment_date'] == today ||
                  m['expected_payment_date'] == today),
        )
        .length,
    inVo.where((m) => boolOf(m['is_due'])).length,
  );
}

// ── useMembers আচরণ ─────────────────────────────────────────────────
/// auto-overdue: কিস্তির তারিখ পেরিয়ে গেছে, পরিশোধ হয়নি, বকেয়া চিহ্নিত নয়
List<DbRow> autoOverdueCandidates(List<DbRow> members, [DateTime? base]) {
  final today = todayDhaka(base);
  return members
      .where(
        (m) =>
            m['loan_payment_date'] != null &&
            m['loan_payment_date'].toString().compareTo(today) < 0 &&
            m['loan_cleared_date'] == null &&
            !boolOf(m['is_due']),
      )
      .toList();
}

/// quickUpdateField toast লেখা হুবহু (is_confirmed/is_late_payer-এও
/// web-এ বকেয়া লেখাই আসে — আচরণ অপরিবর্তিত রাখা হয়েছে)
String quickUpdateToast(String field, bool value) {
  final label = field == 'is_called'
      ? (value ? 'কল করা হয়েছে' : 'কল করা হয়নি')
      : (value ? 'বকেয়া আছে' : 'বকেয়া পরিশোধ হয়েছে');
  return '$label হিসেবে চিহ্নিত করা হয়েছে';
}

/// markAsPaid update payload (updated_at service যোগ করে)
Map<String, dynamic> markPaidUpdates([DateTime? base]) => {
  'loan_payment_date': null,
  'expected_payment_date': null,
  'is_due': false,
  'is_called': false,
  'last_paid_date': todayDhaka(base),
};

/// MemberFormModal submit payload হুবহু: খালি সংখ্যা/তারিখ/note → null,
/// বাকি string যেমন আছে তেমনই।
Map<String, dynamic> memberFormPayload(Map<String, dynamic> form) {
  String s(String k) => (form[k] ?? '').toString();
  num? n(String k) => s(k).isEmpty ? null : num.tryParse(s(k));
  String? d(String k) => s(k).isEmpty ? null : s(k);
  return {
    'full_name': s('full_name'),
    'father_name': s('father_name'),
    'member_number': s('member_number').isEmpty ? null : s('member_number'),
    'village': s('village'),
    'phone_number': s('phone_number'),
    'phone_number_2': s('phone_number_2'),
    'phone_number_3': s('phone_number_3'),
    'vo_number': int.tryParse(s('vo_number')),
    'loan_amount': n('loan_amount'),
    'is_due': form['is_due'] == true,
    'is_called': form['is_called'] == true,
    'loan_payment_date': d('loan_payment_date'),
    'loan_disbursement_date': d('loan_disbursement_date'),
    'expected_payment_date': d('expected_payment_date'),
    'extra_amount': n('extra_amount'),
    'extra_amount_date': d('extra_amount_date'),
    'extra_amount_note': d('extra_amount_note'),
    'is_late_payer': form['is_late_payer'] == true,
  };
}

/// MemberFormModal validation হুবহু
Map<String, String> validateMemberForm(Map<String, dynamic> form) {
  final errs = <String, String>{};
  if ((form['full_name'] ?? '').toString().trim().isEmpty) {
    errs['full_name'] = 'পূর্ণ নাম আবশ্যক';
  }
  if ((form['vo_number'] ?? '').toString().isEmpty) {
    errs['vo_number'] = 'ভিও নম্বর আবশ্যক';
  }
  return errs;
}
// ── Phase B: collections (useCollections/CollectionFormModal) ───────
/// CollectionFormModal submit payload হুবহু: খালি টাকা → 0,
/// bkash খালি → null, khata 'হ্যা' হলেই true।
Map<String, dynamic> collectionFormPayload(Map<String, dynamic> form) {
  String s(String k) => (form[k] ?? '').toString();
  num n(String k) => s(k).isEmpty ? 0 : (num.tryParse(s(k)) ?? 0);
  return {
    'member_id': form['member_id'],
    'transaction_date': s('transaction_date'),
    'prev_savings': n('prev_savings'),
    'current_savings': n('current_savings'),
    'prev_installment': n('prev_installment'),
    'current_installment': n('current_installment'),
    'bkash_number': s('bkash_number').isEmpty ? null : s('bkash_number'),
    'khata_written': s('khata_written') == 'হ্যা',
  };
}

List<DbRow> collectionsByStatus(List<DbRow> collections, String status) =>
    collections.where((c) => c['status'] == status).toList();

/// বই লেখা হয়নি: khata_written false বা null (useCollections হুবহু)
List<DbRow> unwrittenKhataOf(List<DbRow> collections) => collections
    .where((c) => c['khata_written'] == false || c['khata_written'] == null)
    .toList();

String collectionVoKey(DbRow c) {
  final m = c['members'];
  final vo = (m is Map ? m['vo_number'] : null) ?? c['vo_number'];
  return vo?.toString() ?? '?';
}

/// unwrittenKhataByVO হুবহু; VO নম্বর অনুযায়ী সাজানো ('?' শেষে)
List<(String, List<DbRow>)> unwrittenKhataByVo(List<DbRow> collections) {
  final map = <String, List<DbRow>>{};
  for (final c in unwrittenKhataOf(collections)) {
    map.putIfAbsent(collectionVoKey(c), () => []).add(c);
  }
  final entries = map.entries.map((e) => (e.key, e.value)).toList()
    ..sort((a, b) {
      final na = num.tryParse(a.$1), nb = num.tryParse(b.$1);
      if (na != null && nb != null) return na.compareTo(nb);
      if (na != null) return -1;
      if (nb != null) return 1;
      return a.$1.compareTo(b.$1);
    });
  return entries;
}

/// UnwrittenKhataPage search: নাম/সদস্য নং/বিকাশ/ভিও (trim+lowercase)
bool khataSearchMatch(String vo, DbRow c, String query) {
  final q = query.trim().toLowerCase();
  if (q.isEmpty) return true;
  final m = c['members'];
  final values = [
    if (m is Map) m['full_name'],
    if (m is Map) m['member_number'],
    c['bkash_number'],
    vo,
  ];
  return values.any((v) => (v ?? '').toString().toLowerCase().contains(q));
}

// ── Phase B: loan applications (NewLoanPage/LoanFormModal) ──────────
/// LoanFormModal validation হুবহু (ক্রমসহ); null হলে ঠিক আছে।
/// member_number-এ * থাকলেও web-এ যাচাই হয় না — অপরিবর্তিত।
String? validateLoanForm(Map<String, dynamic> form) {
  if ((form['vo_number'] ?? '').toString().isEmpty) return 'ভিও নম্বর দিন';
  if ((form['member_name'] ?? '').toString().trim().isEmpty) {
    return 'সদস্যের নাম দিন';
  }
  if ((form['loan_amount'] ?? '').toString().isEmpty) {
    return 'টাকার পরিমাণ দিন';
  }
  return null;
}

/// LoanFormModal submit payload হুবহু: status form থেকেই আসে
/// (নতুনে 'pending', edit-এ আগের status অপরিবর্তিত থাকে)।
Map<String, dynamic> loanFormPayload(Map<String, dynamic> form) {
  String s(String k) => (form[k] ?? '').toString();
  return {
    'application_type': s('application_type').isEmpty
        ? 'loan'
        : s('application_type'),
    'member_name': s('member_name'),
    'vo_number': int.tryParse(s('vo_number')),
    'member_number': s('member_number'),
    'phone_number': s('phone_number'),
    'loan_amount': s('loan_amount').isEmpty
        ? null
        : num.tryParse(s('loan_amount')),
    'loan_purpose': s('loan_purpose'),
    'disbursement_date': s('disbursement_date').isEmpty
        ? null
        : s('disbursement_date'),
    'notes': s('notes'),
    'status': s('status').isEmpty ? 'pending' : s('status'),
  };
}

List<DbRow> loansByStatus(List<DbRow> loans, String status) =>
    loans.where((l) => l['status'] == status).toList();

// ── Phase B: book collections (BookCollectionPage) ──────────────────
/// handleAddBook validation হুবহু (নাম আগে, তারপর ভিও)
String? validateBookForm(String memberName, String voNumber) {
  if (memberName.trim().isEmpty) return 'সদস্যের নাম দিন';
  if (voNumber.isEmpty) return 'ভিও নম্বর দিন';
  return null;
}

Map<String, dynamic> bookFormPayload({
  required String memberName,
  required String voNumber,
  required String membershipStatus,
  required String note,
}) => {
  'member_name': memberName.trim(),
  'vo_number': int.tryParse(voNumber),
  'membership_status': membershipStatus,
  'note': note,
  'return_status': 'with-me',
};

/// baseFiltered: membership_status filter ('all' হলে সব)
List<DbRow> booksByMembership(List<DbRow> books, String status) => books
    .where((b) => status == 'all' || b['membership_status'] == status)
    .toList();

List<DbRow> filterBooks(
  List<DbRow> books, {
  required String membershipStatus,
  required String selectedVo,
  required String activeTab,
}) => booksByMembership(books, membershipStatus)
    .where(
      (b) =>
          (selectedVo == 'all' || b['vo_number'].toString() == selectedVo) &&
          b['return_status'] == activeTab,
    )
    .toList();

/// VO অনুযায়ী group; web-এর Object.entries numeric key ক্রমে আসে
List<(int, List<DbRow>)> groupBooksByVo(List<DbRow> books) {
  final map = <int, List<DbRow>>{};
  for (final b in books) {
    map.putIfAbsent(numOf(b['vo_number']).toInt(), () => []).add(b);
  }
  return map.entries.map((e) => (e.key, e.value)).toList()
    ..sort((a, b) => a.$1.compareTo(b.$1));
}

/// VO filter chip-এর নম্বরসমূহ (সব বই থেকে, সাজানো)
List<int> bookVoNumbers(List<DbRow> books) =>
    books.map((b) => numOf(b['vo_number']).toInt()).toSet().toList()..sort();

// ── Phase B: notes (NotesPage) ──────────────────────────────────────
/// COLORS + LEGACY_COLORS হুবহু (bg, accent hex)
const noteColors = <(String, String)>[
  ('#fef3c7', '#d97706'),
  ('#dcfce7', '#059669'),
  ('#e8eef6', '#0d1f3c'),
  ('#fee2e2', '#dc2626'),
  ('#ccfbf1', '#0f766e'),
  ('#f1f5f9', '#64748b'),
];

(String, String) noteColorFor(dynamic bg) {
  final key = bg?.toString();
  for (final c in noteColors) {
    if (c.$1 == key) return c;
  }
  return switch (key) {
    '#e0e7ff' => noteColors[2],
    '#f3e8ff' => noteColors[5],
    '#ffedd5' => noteColors[0],
    _ => noteColors[0],
  };
}

Map<String, dynamic> noteFormPayload({
  required String title,
  required String content,
  required String color,
}) => {'title': title, 'content': content, 'color': color};

// ── Phase B: cash calculator (CashCalculator.jsx) ───────────────────
const cashDenominations = <(int, String)>[
  (1000, '১০০০ টাকা'),
  (500, '৫০০ টাকা'),
  (200, '২০০ টাকা'),
  (100, '১০০ টাকা'),
  (50, '৫০ টাকা'),
  (20, '২০ টাকা'),
  (10, '১০ টাকা'),
  (5, '৫ টাকা'),
];

/// JS parseInt হুবহু: শুরু থেকে সংখ্যা, না থাকলে 0 (NaN || 0)
int jsParseInt(dynamic v) {
  final m = RegExp(r'^\s*[+-]?\d+').firstMatch((v ?? '').toString());
  if (m == null) return 0;
  return int.tryParse(m.group(0)!.trim()) ?? 0;
}

class CashTotals {
  final List<({int value, String label, int count, int total})> details;
  final int grandTotal;
  final int totalNotes;
  const CashTotals(this.details, this.grandTotal, this.totalNotes);
}

CashTotals cashTotals(Map<int, String> counts) {
  final details = cashDenominations.map((d) {
    final count = jsParseInt(counts[d.$1]);
    return (value: d.$1, label: d.$2, count: count, total: count * d.$1);
  }).toList();
  return CashTotals(
    details,
    details.fold(0, (s, d) => s + d.total),
    details.fold(0, (s, d) => s + d.count),
  );
}

/// bn-BD সংখ্যা: ১,২৩,৪৫৬ (০-ও দেখায়; formatMoney-এর '—' নয়)
String formatBnNumber(num amount) {
  final neg = amount < 0;
  var s = amount.abs().round().toString();
  if (s.length > 3) {
    final last3 = s.substring(s.length - 3);
    var rest = s.substring(0, s.length - 3);
    final parts = <String>[];
    while (rest.length > 2) {
      parts.insert(0, rest.substring(rest.length - 2));
      rest = rest.substring(0, rest.length - 2);
    }
    if (rest.isNotEmpty) parts.insert(0, rest);
    s = '${parts.join(',')},$last3';
  }
  return '${neg ? '-' : ''}${bengaliDigits(s)}';
}

/// ISO timestamp → Dhaka ক্যালেন্ডার তারিখ 'YYYY-MM-DD'
String? dhakaDateOfIso(dynamic iso) {
  if (iso == null) return null;
  final parsed = DateTime.tryParse(iso.toString());
  if (parsed == null) return null;
  return dateStringOf(parsed.toUtc().add(const Duration(hours: 6)));
}
