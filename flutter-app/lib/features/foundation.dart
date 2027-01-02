// Phase A foundation: theme, data, ownership gating, Bengali
// snackbar/confirm helpers, form helpers, shared report widgets ও
// Supabase service (web hooks-এর আচরণ হুবহু: useMembers/useVOGroups)।
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:url_launcher/url_launcher.dart';

import '../logic.dart';

const navy = Color(0xFF0A1628);
const navy2 = Color(0xFF0D2B52);
const emerald = Color(0xFF059669);
const emeraldLight = Color(0xFF6EE7B7);
const gold = Color(0xFFD9C07A);
const bg = Color(0xFFF4F7FB);
const ink = Color(0xFF0D2B52);
const muted = Color(0xFF64748B);
const borderColor = Color(0xFFE6EDF5);
const danger = Color(0xFFDC2626);

SupabaseClient get db => Supabase.instance.client;

/// Shell data refresh করে নতুন AppData ফেরত দেয় (pushed screen-এর জন্য)
typedef RefreshData = Future<AppData?> Function();

// ── Emblem (web BrandEmblem-এর native রূপ) ──────────────────────────
class Emblem extends StatelessWidget {
  final double size;
  const Emblem({super.key, this.size = 54});

  @override
  Widget build(BuildContext context) {
    return CustomPaint(size: Size(size, size), painter: _EmblemPainter());
  }
}

class _EmblemPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width / 2, size.height / 2);
    final r = size.width / 2;
    canvas.drawCircle(
      c,
      r,
      Paint()
        ..shader = const RadialGradient(
          center: Alignment(-0.4, -0.5),
          colors: [Color(0xFF16406E), Color(0xFF081426)],
        ).createShader(Rect.fromCircle(center: c, radius: r)),
    );
    canvas.drawCircle(
      c,
      r - 1,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = math.max(1, size.width * 0.02)
        ..color = gold.withValues(alpha: 0.85),
    );
    final barW = size.width * 0.13;
    final baseY = size.height * 0.72;
    final heights = [0.20, 0.32, 0.46];
    final colors = [
      const Color(0xFF059669),
      const Color(0xFF10B981),
      emeraldLight,
    ];
    for (var i = 0; i < 3; i++) {
      final x = size.width * (0.27 + i * 0.20);
      final h = size.height * heights[i];
      final rect = RRect.fromRectAndRadius(
        Rect.fromLTWH(x, baseY - h, barW, h),
        Radius.circular(barW * 0.35),
      );
      canvas.drawRRect(rect, Paint()..color = colors[i]);
    }
    final line = Paint()
      ..color = gold
      ..strokeWidth = math.max(1.2, size.width * 0.028)
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(
      Offset(size.width * 0.24, size.height * 0.56),
      Offset(size.width * 0.50, size.height * 0.42),
      line,
    );
    canvas.drawLine(
      Offset(size.width * 0.50, size.height * 0.42),
      Offset(size.width * 0.76, size.height * 0.28),
      line,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

// ── Data ────────────────────────────────────────────────────────────
class AppData {
  List<DbRow> members = [];
  List<DbRow> voGroups = [];
  DashboardStats stats = DashboardStats();
  String? role;
  String? userId;
  String email = '';
  bool allowOwnEdit = false;
  bool allowOwnDelete = false;

  List<DbRow> get activeMembers => activeMembersOf(members, voGroups);
  List<DbRow> get activeKistiMembers =>
      activeMembers.where((m) => m['loan_cleared_date'] == null).toList();

  /// disabled VO-র সদস্য কিনা (রিপোর্ট grouping থেকে বাদ যায়)
  bool isActiveMember(DbRow m) {
    final vo = voByNumber(numOf(m['vo_number']).toInt());
    return vo == null || !boolOf(vo['is_disabled']);
  }

  DbRow? voByNumber(int voNumber) {
    for (final vo in voGroups) {
      if (numOf(vo['vo_number']).toInt() == voNumber) return vo;
    }
    return null;
  }

  // Ownership gating (authStore.js): admin ব্যতিক্রম, staff শুধু নিজের
  // row + profiles toggle অনুযায়ী।
  bool canEdit(DbRow row) => canEditRow(
    role: role,
    userId: userId,
    allowOwnEdit: allowOwnEdit,
    row: row,
  );
  bool canDelete(DbRow row) => canDeleteRow(
    role: role,
    userId: userId,
    allowOwnDelete: allowOwnDelete,
    row: row,
  );
}

Future<AppData> fetchAppData() async {
  final data = AppData();
  final user = db.auth.currentUser;
  data.email = user?.email ?? '';
  data.userId = user?.id;

  final results = await Future.wait<dynamic>([
    db
        .from('members')
        .select(
          'id, full_name, father_name, member_number, phone_number, phone_number_2, phone_number_3, village, vo_number, is_due, is_late_payer, is_confirmed, is_called, loan_amount, extra_amount, extra_amount_date, extra_amount_note, loan_payment_date, expected_payment_date, loan_disbursement_date, loan_cleared_date, last_paid_date, owner_id',
        )
        .order('created_at', ascending: false)
        .limit(2000),
    db
        .from('vo_groups')
        .select(
          'id, vo_number, vo_name, is_disabled, collection_day, next_kisti_date, owner_id',
        )
        .order('vo_number', ascending: true),
    db
        .from('loan_applications')
        .select('disbursement_date, application_type, loan_amount')
        .eq('status', 'pending'),
    db.from('collections').count().eq('status', 'pending'),
    db
        .from('book_collections')
        .count()
        .eq('return_status', 'with-me')
        .eq('membership_status', 'running'),
    db.from('notes').count(),
    db
        .from('collections')
        .count()
        .or('khata_written.eq.false,khata_written.is.null'),
    if (user != null)
      db
          .from('profiles')
          .select('role, allow_own_edit, allow_own_delete')
          .eq('id', user.id)
          .maybeSingle()
    else
      Future.value(null),
  ]);

  List<DbRow> rows(dynamic v) =>
      (v as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
  int countOf(dynamic v) => v as int;

  data.members = rows(results[0]);
  data.voGroups = rows(results[1]);
  final loanApps = rows(results[2]);
  data.stats = computeStats(
    members: data.members,
    voGroups: data.voGroups,
    pendingLoanApps: loanApps,
    pendingCollections: countOf(results[3]),
    runningBooks: countOf(results[4]),
    totalNotes: countOf(results[5]),
    unwrittenKhata: countOf(results[6]),
  );
  final profile = results[7] as Map?;
  data.role = profile?['role']?.toString();
  // authStore.js: profile থাকলে toggle null হলেও true ধরা হয় (!== false)
  data.allowOwnEdit = profile != null && profile['allow_own_edit'] != false;
  data.allowOwnDelete = profile != null && profile['allow_own_delete'] != false;
  return data;
}

// ── Snackbar / confirm ──────────────────────────────────────────────
void showSnack(BuildContext context, String message, {bool error = false}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Icon(
              error ? Icons.error_outline : Icons.check_circle_outline,
              color: error ? const Color(0xFFFCA5A5) : emeraldLight,
              size: 19,
            ),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                message,
                style: const TextStyle(color: Colors.white, fontSize: 13.5),
              ),
            ),
          ],
        ),
        backgroundColor: navy,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
        margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        duration: const Duration(seconds: 3),
      ),
    );
}

/// সাধারণ নিশ্চিতকরণ dialog; true হলে এগিয়ে যাওয়া যাবে।
Future<bool> confirmDialog(
  BuildContext context, {
  required String title,
  required String message,
  String confirmLabel = 'হ্যাঁ',
  String cancelLabel = 'বাতিল',
  bool dangerAction = false,
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      title: Text(
        title,
        style: const TextStyle(
          fontSize: 16.5,
          fontWeight: FontWeight.w800,
          color: ink,
        ),
      ),
      content: Text(
        message,
        style: const TextStyle(fontSize: 13.5, color: muted, height: 1.55),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(ctx).pop(false),
          child: Text(cancelLabel, style: const TextStyle(color: muted)),
        ),
        FilledButton(
          onPressed: () => Navigator.of(ctx).pop(true),
          style: FilledButton.styleFrom(
            backgroundColor: dangerAction ? danger : emerald,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(11),
            ),
          ),
          child: Text(confirmLabel),
        ),
      ],
    ),
  );
  return result ?? false;
}

/// Root পেজের (Dashboard shell / Login) back-button আচরণ।
///
/// Root route-এ back দিলে অ্যাপ সরাসরি বন্ধ হবে না:
/// 1. [onBackHandled] true ফেরত দিলে back সেখানেই সামলানো হয়েছে
///    (যেমন drawer বন্ধ করা, অন্য tab থেকে Dashboard-এ ফেরা)।
/// 2. না হলে বাংলা confirm dialog আসবে; "হ্যাঁ, বন্ধ করুন" দিলেই
///    কেবল অ্যাপ বন্ধ হবে।
///
/// Pushed page, dialog বা bottom-sheet form খোলা থাকলে সেগুলোই
/// সবার উপরের route, তাই back-এ আগে সেগুলোই বন্ধ হয় — এই scope
/// তখন ডাকা হয় না।
class RootBackScope extends StatefulWidget {
  const RootBackScope({
    super.key,
    required this.child,
    this.onBackHandled,
    this.onExitConfirmed,
  });

  final Widget child;

  /// true ফেরত দিলে back সামলানো হয়েছে ধরে নেওয়া হবে, confirm
  /// dialog আসবে না।
  final bool Function()? onBackHandled;

  /// Test-এর জন্য; না দিলে [SystemNavigator.pop] দিয়ে অ্যাপ বন্ধ হয়।
  final Future<void> Function()? onExitConfirmed;

  @override
  State<RootBackScope> createState() => _RootBackScopeState();
}

class _RootBackScopeState extends State<RootBackScope> {
  bool _confirmOpen = false;

  Future<void> _onBack() async {
    if (widget.onBackHandled?.call() ?? false) return;
    if (_confirmOpen) return;
    _confirmOpen = true;
    try {
      final exit = await confirmDialog(
        context,
        title: 'অ্যাপ বন্ধ করবেন?',
        message: 'আপনি কি অ্যাপ থেকে বের হতে চান?',
        confirmLabel: 'হ্যাঁ, বন্ধ করুন',
        cancelLabel: 'না',
      );
      if (!exit) return;
      final onExit = widget.onExitConfirmed;
      if (onExit != null) {
        await onExit();
      } else {
        await SystemNavigator.pop();
      }
    } finally {
      _confirmOpen = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        _onBack();
      },
      child: widget.child,
    );
  }
}

/// DeleteConfirmModal.jsx-এর লেখা হুবহু।
Future<bool> confirmDeleteMember(BuildContext context, String? memberName) {
  return showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      title: const Row(
        children: [
          Icon(Icons.warning_amber_outlined, color: danger, size: 23),
          SizedBox(width: 9),
          Text(
            'সদস্য মুছে ফেলুন',
            style: TextStyle(
              fontSize: 16.5,
              fontWeight: FontWeight.w800,
              color: ink,
            ),
          ),
        ],
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFFFFBEB),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFFDE68A)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'মুছে ফেলা হবে',
                  style: TextStyle(
                    fontSize: 11.5,
                    color: Color(0xFFB45309),
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  memberName ?? '',
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: ink,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          const Text(
            'আপনি কি নিশ্চিত যে এই সদস্যকে মুছে ফেলতে চান?',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 13.5, color: muted, height: 1.6),
          ),
          const Text(
            'এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 13.5,
              color: Color(0xFFB91C1C),
              fontWeight: FontWeight.w700,
              height: 1.6,
            ),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(ctx).pop(false),
          child: const Text('বাতিল', style: TextStyle(color: muted)),
        ),
        FilledButton.icon(
          onPressed: () => Navigator.of(ctx).pop(true),
          icon: const Icon(Icons.delete_outline, size: 18),
          label: const Text('হ্যাঁ, মুছে ফেলুন'),
          style: FilledButton.styleFrom(
            backgroundColor: danger,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(11),
            ),
          ),
        ),
      ],
    ),
  ).then((v) => v ?? false);
}

// ── Form helpers ────────────────────────────────────────────────────
InputDecoration fieldDecoration(String hint, {String? error, Widget? suffix}) {
  OutlineInputBorder border(Color c, [double w = 1]) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(13),
    borderSide: BorderSide(color: c, width: w),
  );
  return InputDecoration(
    hintText: hint,
    hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 13.5),
    errorText: error,
    suffixIcon: suffix,
    filled: true,
    fillColor: const Color(0xFFF8FAFC),
    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
    border: border(borderColor),
    enabledBorder: border(
      error != null ? const Color(0xFFFCA5A5) : borderColor,
    ),
    focusedBorder: border(emerald, 1.6),
    errorBorder: border(const Color(0xFFFCA5A5)),
    focusedErrorBorder: border(danger, 1.4),
  );
}

class FormFieldLabel extends StatelessWidget {
  final String label;
  final bool required;
  final String? hint;
  const FormFieldLabel(
    this.label, {
    super.key,
    this.required = false,
    this.hint,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: RichText(
        text: TextSpan(
          style: const TextStyle(
            fontSize: 13.5,
            fontWeight: FontWeight.w600,
            color: Color(0xFF334155),
          ),
          children: [
            TextSpan(text: label),
            if (required)
              const TextSpan(
                text: ' *',
                style: TextStyle(color: danger),
              ),
            if (hint != null)
              TextSpan(
                text: ' ($hint)',
                style: const TextStyle(
                  color: Color(0xFF94A3B8),
                  fontWeight: FontWeight.w500,
                  fontSize: 11.5,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class FormSectionLabel extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool amber;
  const FormSectionLabel(
    this.icon,
    this.label, {
    super.key,
    this.amber = false,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 11),
      child: Row(
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              color: amber ? const Color(0xFFFEF3C7) : null,
              gradient: amber
                  ? null
                  : const LinearGradient(
                      colors: [Color(0xFF0D1F3C), Color(0xFF123A3A)],
                    ),
              borderRadius: BorderRadius.circular(9),
              border: Border.all(
                color: amber
                    ? const Color(0xFFFDE68A)
                    : gold.withValues(alpha: 0.4),
              ),
            ),
            child: Icon(
              icon,
              size: 16,
              color: amber ? const Color(0xFFB45309) : emeraldLight,
            ),
          ),
          const SizedBox(width: 9),
          Text(
            label,
            style: TextStyle(
              fontSize: 13.5,
              fontWeight: FontWeight.w800,
              color: amber ? const Color(0xFF92400E) : ink,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Container(
              height: 1,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    amber
                        ? const Color(0xFFFDE68A)
                        : gold.withValues(alpha: 0.6),
                    borderColor,
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// তারিখ বাছাই field; value 'YYYY-MM-DD' বা ''।
class DateField extends StatelessWidget {
  final String value;
  final ValueChanged<String> onChanged;
  final String hint;
  const DateField({
    super.key,
    required this.value,
    required this.onChanged,
    this.hint = 'তারিখ নির্বাচন করুন',
  });

  Future<void> _pick(BuildContext context) async {
    final parsed = DateTime.tryParse(value);
    final picked = await showDatePicker(
      context: context,
      initialDate: parsed ?? DateTime.now(),
      firstDate: DateTime(2000),
      lastDate: DateTime(2100),
      helpText: 'তারিখ নির্বাচন করুন',
      cancelText: 'বাতিল',
      confirmText: 'ঠিক আছে',
      builder: (ctx, child) => Theme(
        data: Theme.of(ctx).copyWith(
          colorScheme: Theme.of(ctx).colorScheme
              .copyWith(primary: emerald, onPrimary: Colors.white),
        ),
        child: child!,
      ),
    );
    if (picked != null) onChanged(dateStringOf(picked));
  }

  @override
  Widget build(BuildContext context) {
    final has = value.isNotEmpty;
    return InkWell(
      onTap: () => _pick(context),
      borderRadius: BorderRadius.circular(13),
      child: InputDecorator(
        decoration: fieldDecoration(
          hint,
          suffix: has
              ? IconButton(
                  icon: const Icon(Icons.close, size: 17, color: muted),
                  tooltip: 'তারিখ মুছুন',
                  onPressed: () => onChanged(''),
                )
              : const Icon(
                  Icons.calendar_today_outlined,
                  size: 18,
                  color: muted,
                ),
        ),
        child: Text(
          has ? '${formatDateBn(value)}  (${bengaliDigits(value)})' : hint,
          style: TextStyle(
            fontSize: 13.5,
            color: has ? ink : const Color(0xFF94A3B8),
            fontWeight: has ? FontWeight.w600 : FontWeight.w400,
          ),
        ),
      ),
    );
  }
}

/// MemberFormModal ToggleRow-এর native রূপ
class FormToggleRow extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color color;
  final bool value;
  final ValueChanged<bool> onChanged;
  const FormToggleRow({
    super.key,
    required this.label,
    required this.icon,
    required this.color,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7),
      decoration: BoxDecoration(
        color: value ? color.withValues(alpha: 0.07) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: value
              ? color.withValues(alpha: 0.35)
              : const Color(0xFFE2E8F0),
          width: 1.4,
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: value
                  ? color.withValues(alpha: 0.14)
                  : const Color(0xFFEEF2F6),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(
              icon,
              size: 17,
              color: value ? color : const Color(0xFF94A3B8),
            ),
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1E293B),
              ),
            ),
          ),
          Switch(
            value: value,
            onChanged: onChanged,
            activeThumbColor: Colors.white,
            activeTrackColor: color,
          ),
        ],
      ),
    );
  }
}

/// Bottom-sheet form-এর navy header + বাতিল/সেভ footer কাঠামো
class FormSheet extends StatelessWidget {
  final String title;
  final String subtitle;
  final IconData icon;
  final List<Widget> children;
  final VoidCallback onCancel;
  final VoidCallback? onSubmit;
  final String submitLabel;
  final String savingLabel;
  final String cancelLabel;
  final bool saving;
  const FormSheet({
    super.key,
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.children,
    required this.onCancel,
    required this.onSubmit,
    required this.submitLabel,
    this.savingLabel = 'সংরক্ষণ হচ্ছে...',
    this.cancelLabel = 'বাতিল',
    this.saving = false,
  });

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: Container(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.of(context).size.height * 0.94,
        ),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.fromLTRB(18, 15, 12, 15),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    Color(0xFF0A1628),
                    Color(0xFF0D1F3C),
                    Color(0xFF0A2E2A),
                  ],
                ),
                borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
              ),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: emerald.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: emeraldLight.withValues(alpha: 0.35),
                      ),
                    ),
                    child: Icon(icon, color: emeraldLight, size: 21),
                  ),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: const TextStyle(
                            color: Color(0xFFF8FAFC),
                            fontSize: 16.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          subtitle,
                          style: const TextStyle(
                            color: Color(0xD9CBE1DB),
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(
                      Icons.close,
                      color: Color(0xFFE2E8F0),
                      size: 20,
                    ),
                    tooltip: 'বন্ধ করুন',
                    onPressed: saving ? null : onCancel,
                  ),
                ],
              ),
            ),
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: children,
                ),
              ),
            ),
            Container(
              padding: EdgeInsets.fromLTRB(
                18,
                13,
                18,
                13 + MediaQuery.of(context).padding.bottom,
              ),
              decoration: const BoxDecoration(
                color: Color(0xFFFBFCFE),
                border: Border(top: BorderSide(color: Color(0xFFEEF2F7))),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: SizedBox(
                      height: 52,
                      child: OutlinedButton(
                        onPressed: saving ? null : onCancel,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: const Color(0xFF475569),
                          side: const BorderSide(
                            color: Color(0xFFDBE5F0),
                            width: 1.4,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(13),
                          ),
                        ),
                        child: Text(
                          cancelLabel,
                          style: TextStyle(
                            fontSize: 14.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: SizedBox(
                      height: 52,
                      child: FilledButton(
                        onPressed: saving ? null : onSubmit,
                        style: FilledButton.styleFrom(
                          backgroundColor: emerald,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(13),
                          ),
                        ),
                        child: saving
                            ? Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const SizedBox(
                                    width: 17,
                                    height: 17,
                                    child: CircularProgressIndicator(
                                      color: Colors.white,
                                      strokeWidth: 2.4,
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    savingLabel,
                                    style: const TextStyle(
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              )
                            : Text(
                                submitLabel,
                                style: const TextStyle(
                                  fontSize: 14.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

Future<T?> showFormSheet<T>(BuildContext context, WidgetBuilder builder) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: builder,
  );
}

// ── Shared page widgets ─────────────────────────────────────────────
class PageBanner extends StatelessWidget {
  final String title;
  final String sub;
  final List<(String, String)> chips;
  final Widget? action;
  const PageBanner({
    super.key,
    required this.title,
    required this.sub,
    this.chips = const [],
    this.action,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF081426), navy2, Color(0xFF0A3D3A)],
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: const [
          BoxShadow(
            color: Color(0x59081426),
            blurRadius: 24,
            offset: Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Emblem(size: 48),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      sub,
                      style: const TextStyle(
                        color: Color(0xB8FFFFFF),
                        fontSize: 12.5,
                      ),
                    ),
                  ],
                ),
              ),
              ?action,
            ],
          ),
          if (chips.isNotEmpty) ...[
            const SizedBox(height: 14),
            Wrap(
              spacing: 9,
              runSpacing: 9,
              children: [
                for (final (label, value) in chips)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 9,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(13),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.14),
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          value,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(width: 7),
                        Text(
                          label,
                          style: const TextStyle(
                            color: Color(0xADFFFFFF),
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ],
          const SizedBox(height: 13),
          Container(height: 2, color: gold.withValues(alpha: 0.85)),
        ],
      ),
    );
  }
}

class EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? sub;
  final Widget? action;
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.sub,
    this.action,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 36),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: borderColor),
      ),
      child: Column(
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0A1628), Color(0xFF0A3D3A)],
              ),
              borderRadius: BorderRadius.circular(18),
            ),
            child: Icon(icon, color: emeraldLight, size: 32),
          ),
          const SizedBox(height: 14),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 15.5,
              fontWeight: FontWeight.w800,
              color: ink,
            ),
          ),
          if (sub != null) ...[
            const SizedBox(height: 5),
            Text(
              sub!,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 13, color: muted, height: 1.5),
            ),
          ],
          if (action != null) ...[const SizedBox(height: 16), action!],
        ],
      ),
    );
  }
}

class LoadingState extends StatelessWidget {
  final String label;
  const LoadingState({super.key, this.label = 'তথ্য লোড হচ্ছে...'});
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 60),
    child: Column(
      children: [
        const CircularProgressIndicator(color: emerald),
        const SizedBox(height: 14),
        Text(label, style: const TextStyle(color: muted, fontSize: 13.5)),
      ],
    ),
  );
}

class SearchField extends StatelessWidget {
  final String hint;
  final ValueChanged<String> onChanged;
  const SearchField({super.key, required this.hint, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return TextField(
      onChanged: onChanged,
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 13.5),
        prefixIcon: const Icon(Icons.search, color: emerald, size: 21),
        filled: true,
        fillColor: Colors.white,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 15,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: borderColor),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: borderColor),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: emerald, width: 1.6),
        ),
      ),
    );
  }
}

Widget pillChip(String text, Color color, {IconData? icon}) {
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
    decoration: BoxDecoration(
      color: color.withValues(alpha: 0.09),
      borderRadius: BorderRadius.circular(20),
      border: Border.all(color: color.withValues(alpha: 0.32)),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (icon != null) ...[
          Icon(icon, size: 11, color: color),
          const SizedBox(width: 3),
        ],
        Text(
          text,
          style: TextStyle(
            color: color,
            fontSize: 10.5,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    ),
  );
}

/// Pushed report page-এর Scaffold (navy AppBar + gold hairline)
class ReportScaffold extends StatelessWidget {
  final String title;
  final Widget body;
  final VoidCallback? onRefreshTap;
  const ReportScaffold({
    super.key,
    required this.title,
    required this.body,
    this.onRefreshTap,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Row(
          children: [
            const Emblem(size: 32),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 16.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const Text(
                    'SM BRAC PANEL',
                    style: TextStyle(
                      fontSize: 10,
                      letterSpacing: 1.6,
                      color: Color(0xFF9FB6CC),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          if (onRefreshTap != null)
            IconButton(
              icon: const Icon(Icons.refresh),
              tooltip: 'রিফ্রেশ',
              onPressed: onRefreshTap,
            ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(2),
          child: Container(height: 2, color: gold.withValues(alpha: 0.8)),
        ),
      ),
      body: body,
    );
  }
}

/// VO accordion card (kisti/due/late রিপোর্টের অভিন্ন কাঠামো)
class VoAccordionCard extends StatefulWidget {
  final int voNumber;
  final String? voName;
  final String countLabel;
  final String? extraBadge;
  final Color accent;
  final List<Widget> children;
  final VoidCallback? onGoToVo;
  const VoAccordionCard({
    super.key,
    required this.voNumber,
    this.voName,
    required this.countLabel,
    this.extraBadge,
    this.accent = emerald,
    required this.children,
    this.onGoToVo,
  });

  @override
  State<VoAccordionCard> createState() => _VoAccordionCardState();
}

class _VoAccordionCardState extends State<VoAccordionCard> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: borderColor),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0F0D2B52),
            blurRadius: 10,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          InkWell(
            onTap: () => setState(() => _expanded = !_expanded),
            borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 13, 10, 13),
              child: Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [navy, navy2, Color(0xFF0A3D3A)],
                      ),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      Icons.groups_outlined,
                      color: emeraldLight,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'ভিও নং- ${bengaliDigits(widget.voNumber.toString().padLeft(2, '0'))}',
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: ink,
                          ),
                        ),
                        if (widget.voName != null && widget.voName!.isNotEmpty)
                          Text(
                            widget.voName!,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 12, color: muted),
                          ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      pillChip(widget.countLabel, widget.accent),
                      if (widget.extraBadge != null) ...[
                        const SizedBox(height: 4),
                        pillChip(widget.extraBadge!, danger),
                      ],
                    ],
                  ),
                  const SizedBox(width: 4),
                  Icon(
                    _expanded ? Icons.expand_less : Icons.expand_more,
                    color: muted,
                    size: 22,
                  ),
                ],
              ),
            ),
          ),
          Container(
            decoration: const BoxDecoration(
              border: Border(top: BorderSide(color: Color(0xFFF1F5F9))),
            ),
            child: Row(
              children: [
                if (widget.onGoToVo != null)
                  Expanded(
                    child: TextButton.icon(
                      onPressed: widget.onGoToVo,
                      icon: const Icon(Icons.chevron_right, size: 17),
                      label: const Text('এই ভিও-তে যান'),
                      style: TextButton.styleFrom(
                        foregroundColor: emerald,
                        textStyle: const TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                Expanded(
                  child: TextButton.icon(
                    onPressed: () => setState(() => _expanded = !_expanded),
                    icon: Icon(
                      _expanded ? Icons.expand_less : Icons.expand_more,
                      size: 16,
                    ),
                    label: Text(_expanded ? 'লুকান' : 'দেখুন'),
                    style: TextButton.styleFrom(
                      foregroundColor: muted,
                      textStyle: const TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          if (_expanded)
            Container(
              decoration: const BoxDecoration(
                border: Border(top: BorderSide(color: Color(0xFFF1F5F9))),
              ),
              child: Column(children: widget.children),
            ),
        ],
      ),
    );
  }
}

/// রিপোর্টের সদস্য row (avatar + নাম/chips + meta + ডানদিকের badge)
/// সদস্য avatar: নামের প্রথম অক্ষরের বদলে সদস্য নম্বর।
/// লম্বা নম্বর FittedBox দিয়ে বাক্সের ভিতরে ছোট হয়ে বসে।
Widget memberNumberAvatar(
  Object? memberNumber, {
  double size = 42,
  bool light = false,
  String fallback = 'স',
}) {
  final num = (memberNumber ?? '').toString().trim();
  final label = num.isNotEmpty ? num : fallback;
  return Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      gradient: light
          ? null
          : const LinearGradient(
              colors: [navy, navy2, Color(0xFF0A3D3A)],
            ),
      color: light ? const Color(0xFFEEF3F9) : null,
      borderRadius: BorderRadius.circular(13),
      border: Border.all(
        color: light ? const Color(0xFFDBE5F0) : gold.withValues(alpha: 0.5),
      ),
    ),
    alignment: Alignment.center,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 3),
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Text(
          label,
          maxLines: 1,
          style: TextStyle(
            color: light ? navy2 : const Color(0xFFF5D08A),
            fontSize: size * 0.4,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
    ),
  );
}

class ReportMemberRow extends StatelessWidget {
  final DbRow member;
  final List<Widget> chips;
  final List<Widget> meta;
  final Widget? trailing;
  const ReportMemberRow({
    super.key,
    required this.member,
    this.chips = const [],
    this.meta = const [],
    this.trailing,
  });

  @override
  Widget build(BuildContext context) {
    final name = (member['full_name'] ?? '').toString().trim();
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          memberNumberAvatar(
            member['member_number'],
            size: 40,
            light: true,
            fallback: name.isNotEmpty ? name[0] : 'স',
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      name,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: ink,
                      ),
                    ),
                    ...chips,
                  ],
                ),
                if (meta.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Wrap(spacing: 12, runSpacing: 3, children: meta),
                ],
              ],
            ),
          ),
          if (trailing case final t?) ...[const SizedBox(width: 8), t],
        ],
      ),
    );
  }
}

Widget metaItem(
  IconData icon,
  String text, {
  Color? color,
  bool bold = false,
  bool wrapText = false,
}) {
  final style = TextStyle(
    fontSize: 12,
    color: color ?? muted,
    fontWeight: bold ? FontWeight.w700 : FontWeight.w400,
    height: wrapText ? 1.45 : null,
  );
  if (wrapText) {
    // ঠিকানার মতো লম্বা লেখা: পুরো প্রস্থ নিয়ে wrap হবে, কাটবে না।
    return SizedBox(
      width: double.infinity,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 2),
            child: Icon(icon, size: 12.5, color: color ?? const Color(0xFF94A3B8)),
          ),
          const SizedBox(width: 4),
          Expanded(child: Text(text, style: style)),
        ],
      ),
    );
  }
  return Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Icon(icon, size: 12.5, color: color ?? const Color(0xFF94A3B8)),
      const SizedBox(width: 4),
      Text(text, style: style),
    ],
  );
}

/// Overdue severity (web-এর রঙ/লেবেল হুবহু)
({Color bg, Color border, Color text, String label})? overdueSeverity(
  int? days,
) {
  if (days == null || days == 0) return null;
  if (days >= 15) {
    return (
      bg: const Color(0xFFFEF2F2),
      border: const Color(0xFFFECACA),
      text: const Color(0xFF991B1B),
      label: 'জরুরি',
    );
  }
  if (days >= 10) {
    return (
      bg: const Color(0xFFFEF2F2),
      border: const Color(0xFFFECACA),
      text: danger,
      label: 'গুরুতর',
    );
  }
  if (days >= 5) {
    return (
      bg: const Color(0xFFFFFBEB),
      border: const Color(0xFFFDE68A),
      text: const Color(0xFFB45309),
      label: 'মনোযোগ দিন',
    );
  }
  return (
    bg: const Color(0xFFFFFBEB),
    border: const Color(0xFFFDE68A),
    text: const Color(0xFFD97706),
    label: 'সামান্য',
  );
}

Widget overdueBadge(int days) {
  final sev = overdueSeverity(days)!;
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(
      color: sev.bg,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: sev.border),
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          bengaliDigits(days),
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w800,
            color: sev.text,
            height: 1.1,
          ),
        ),
        Text(
          'দিন পূর্বে',
          style: TextStyle(
            fontSize: 9.5,
            fontWeight: FontWeight.w700,
            color: sev.text,
          ),
        ),
      ],
    ),
  );
}

// ── Phone actions (MemberCard tel/WhatsApp/IMO) ─────────────────────
Future<void> openPhone(BuildContext context, String phone) async {
  final uri = Uri.parse('tel:$phone');
  if (!await launchUrl(uri) && context.mounted) {
    showSnack(context, 'কল করা যায়নি', error: true);
  }
}

Future<void> openWhatsApp(BuildContext context, String phone) async {
  final uri = Uri.parse('https://wa.me/${intlPhone(phone)}');
  if (!await launchUrl(uri, mode: LaunchMode.externalApplication) &&
      context.mounted) {
    showSnack(context, 'WhatsApp খোলা যায়নি', error: true);
  }
}

Future<void> openImo(BuildContext context, String phone) async {
  final uri = Uri.parse('https://www.imo.im/chat?phone=${intlPhone(phone)}');
  if (!await launchUrl(uri, mode: LaunchMode.externalApplication) &&
      context.mounted) {
    showSnack(context, 'IMO খোলা যায়নি', error: true);
  }
}

// ── Services (web hooks হুবহু; owner_id সেট করা হয় না — DB trigger) ──
class ServiceResult {
  final String? errorMessage;
  const ServiceResult.ok() : errorMessage = null;
  const ServiceResult.error(this.errorMessage);
  bool get ok => errorMessage == null;
}

String _nowIso() => DateTime.now().toUtc().toIso8601String();

class MemberService {
  /// useMembers.addMember: একই VO-তে member_number duplicate হলে বাধা
  static Future<ServiceResult> add(Map<String, dynamic> payload) async {
    try {
      if (payload['member_number'] != null) {
        final existing = await db
            .from('members')
            .select('id')
            .eq('member_number', payload['member_number'])
            .eq('vo_number', payload['vo_number'])
            .maybeSingle();
        if (existing != null) {
          return const ServiceResult.error(
            'এই ভিও-তে সদস্য নাম্বারটি ইতিমধ্যে ব্যবহার করা হয়েছে',
          );
        }
      }
      await db.from('members').insert(payload).select().single();
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('সদস্য যোগ করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> update(
    dynamic id,
    Map<String, dynamic> payload,
  ) async {
    try {
      if (payload['member_number'] != null) {
        final existing = await db
            .from('members')
            .select('id')
            .eq('member_number', payload['member_number'])
            .eq('vo_number', payload['vo_number'])
            .neq('id', id)
            .maybeSingle();
        if (existing != null) {
          return const ServiceResult.error(
            'এই ভিও-তে সদস্য নাম্বারটি ইতিমধ্যে ব্যবহার করা হয়েছে',
          );
        }
      }
      await db
          .from('members')
          .update({...payload, 'updated_at': _nowIso()})
          .eq('id', id)
          .select()
          .single();
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('সদস্যের তথ্য আপডেট করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> delete(dynamic id) async {
    try {
      await db.from('members').delete().eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('সদস্য মুছে ফেলতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> quickUpdate(
    dynamic id,
    String field,
    bool value,
  ) async {
    try {
      await db
          .from('members')
          .update({field: value, 'updated_at': _nowIso()})
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('আপডেট করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> markPaid(dynamic id) async {
    try {
      await db
          .from('members')
          .update({...markPaidUpdates(), 'updated_at': _nowIso()})
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('পরিশোধ চিহ্নিত করতে ব্যর্থ হয়েছে');
    }
  }

  /// VO detail bulk: পরিশোধিত (loan_payment_date null) সদস্যদের
  /// আগামী মাসের তারিখ + vo_groups.next_kisti_date (web হুবহু)
  static Future<ServiceResult> setNextMonthDateForPaidMembers({
    required List<DbRow> voMembers,
    required int voNumber,
    required String dateStr,
    dynamic voId,
  }) async {
    try {
      final toUpdate = voMembers
          .where(
            (m) =>
                m['loan_payment_date'] == null &&
                numOf(m['vo_number']).toInt() == voNumber,
          )
          .toList();
      if (toUpdate.isEmpty) {
        return const ServiceResult.error(
          'এই ভিও-তে কোনো পরিশোধিত মেম্বার পাওয়া যায়নি',
        );
      }
      await db
          .from('members')
          .update({'loan_payment_date': dateStr, 'updated_at': _nowIso()})
          .inFilter('id', toUpdate.map((m) => m['id']).toList());
      if (voId != null) {
        try {
          await db
              .from('vo_groups')
              .update({'next_kisti_date': dateStr})
              .eq('id', voId);
        } catch (_) {
          // web-এ এই update-এর error দেখানো হয় না
        }
      }
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('তারিখ আপডেট করতে ব্যর্থ হয়েছে');
    }
  }

  /// useMembers auto-overdue (নীরব background update, toast নেই)
  static Future<bool> markAutoOverdue(List<DbRow> members) async {
    final candidates = autoOverdueCandidates(members);
    if (candidates.isEmpty) return false;
    try {
      await db
          .from('members')
          .update({'is_due': true})
          .inFilter('id', candidates.map((m) => m['id']).toList());
      return true;
    } catch (_) {
      return false;
    }
  }
}

class VoService {
  static Future<ServiceResult> add(Map<String, dynamic> payload) async {
    try {
      await db.from('vo_groups').insert(payload).select().single();
      return const ServiceResult.ok();
    } on PostgrestException catch (e) {
      return ServiceResult.error(
        e.code == '23505'
            ? 'এই ভিও নম্বর ইতিমধ্যে বিদ্যমান'
            : 'ভিও যোগ করতে ব্যর্থ হয়েছে',
      );
    } catch (_) {
      return const ServiceResult.error('ভিও যোগ করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> update(
    dynamic id,
    Map<String, dynamic> payload,
  ) async {
    try {
      await db.from('vo_groups').update(payload).eq('id', id).select().single();
      return const ServiceResult.ok();
    } on PostgrestException catch (e) {
      return ServiceResult.error(
        e.code == '23505'
            ? 'এই ভিও নম্বর ইতিমধ্যে বিদ্যমান'
            : 'ভিও আপডেট করতে ব্যর্থ হয়েছে',
      );
    } catch (_) {
      return const ServiceResult.error('ভিও আপডেট করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> delete(dynamic id) async {
    try {
      await db.from('vo_groups').delete().eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('ভিও মুছে ফেলতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> toggleDisabled(
    dynamic id,
    bool isDisabled,
  ) async {
    try {
      await db
          .from('vo_groups')
          .update({'is_disabled': isDisabled})
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('ভিও আপডেট করতে ব্যর্থ হয়েছে');
    }
  }
}
