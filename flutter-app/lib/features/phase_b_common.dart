// Phase B shared: Supabase services (web hooks/pages-এর query ও toast
// হুবহু; owner_id সেট করা হয় না — DB trigger) ও অভিন্ন widget
// (tabs, add বাটন, dropdown, confirm)।
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../logic.dart';
import 'foundation.dart';

String _nowIso() => DateTime.now().toUtc().toIso8601String();

String _errMsg(Object e) =>
    e is PostgrestException ? e.message : 'Unknown error';

List<DbRow> _rows(dynamic v) =>
    (v as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();

/// fetch ফলাফল: rows অথবা বাংলা error বার্তা (web toast হুবহু)
typedef FetchResult = ({List<DbRow> rows, String? error});

// ── Collections (useCollections.js) ─────────────────────────────────
class CollectionService {
  static Future<FetchResult> fetch() async {
    try {
      final data = await db
          .from('collections')
          .select('*, members(full_name, member_number, vo_number)')
          .order('created_at', ascending: false);
      return (rows: _rows(data), error: null);
    } catch (_) {
      return (rows: <DbRow>[], error: 'কালেকশন লোড করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> add(Map<String, dynamic> payload) async {
    try {
      await db
          .from('collections')
          .insert({...payload, 'status': 'pending'})
          .select()
          .single();
      return const ServiceResult.ok();
    } catch (e) {
      return ServiceResult.error(
        'কালেকশন সেভ করতে ব্যর্থ হয়েছে: ${_errMsg(e)}',
      );
    }
  }

  static Future<ServiceResult> markCompleted(dynamic id) async {
    try {
      await db
          .from('collections')
          .update({'status': 'completed', 'updated_at': _nowIso()})
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('পোস্টিং সম্পন্ন করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> delete(dynamic id) async {
    try {
      await db.from('collections').delete().eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('কালেকশন মুছতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> updateKhata(dynamic id, bool written) async {
    try {
      await db
          .from('collections')
          .update({'khata_written': written})
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('বই অবস্থা আপডেট ব্যর্থ');
    }
  }
}

// ── Loan applications (NewLoanPage.jsx) ─────────────────────────────
class LoanService {
  static Future<FetchResult> fetch() async {
    try {
      final data = await db
          .from('loan_applications')
          .select('*')
          .order('created_at', ascending: false);
      return (rows: _rows(data), error: null);
    } catch (_) {
      return (rows: <DbRow>[], error: 'তথ্য লোড করতে ব্যর্থ');
    }
  }

  static Future<ServiceResult> add(Map<String, dynamic> payload) async {
    try {
      await db.from('loan_applications').insert(payload);
      return const ServiceResult.ok();
    } catch (e) {
      return ServiceResult.error('ব্যর্থ হয়েছে: ${_errMsg(e)}');
    }
  }

  static Future<ServiceResult> update(
    dynamic id,
    Map<String, dynamic> payload,
  ) async {
    try {
      await db
          .from('loan_applications')
          .update({...payload, 'updated_at': _nowIso()})
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (e) {
      return ServiceResult.error('ব্যর্থ হয়েছে: ${_errMsg(e)}');
    }
  }

  static Future<ServiceResult> delete(dynamic id) async {
    try {
      await db.from('loan_applications').delete().eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('মুছে ফেলতে ব্যর্থ');
    }
  }

  static Future<ServiceResult> complete(dynamic id) async {
    try {
      await db
          .from('loan_applications')
          .update({'status': 'completed', 'updated_at': _nowIso()})
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('আপডেট ব্যর্থ');
    }
  }
}

// ── Book collections (BookCollectionPage.jsx) ───────────────────────
class BookService {
  static Future<FetchResult> fetch() async {
    try {
      final data = await db
          .from('book_collections')
          .select('*')
          .order('created_at', ascending: false);
      return (rows: _rows(data), error: null);
    } catch (_) {
      return (rows: <DbRow>[], error: 'তথ্য লোড করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> add(Map<String, dynamic> payload) async {
    try {
      await db.from('book_collections').insert(payload);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('যোগ করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> setReturnStatus(
    dynamic id,
    String status,
  ) async {
    try {
      await db
          .from('book_collections')
          .update({
            'return_status': status,
            'returned_at': status == 'returned' ? _nowIso() : null,
          })
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('আপডেট করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> setMembershipStatus(
    dynamic id,
    String status,
  ) async {
    try {
      await db
          .from('book_collections')
          .update({'membership_status': status})
          .eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('আপডেট করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> updateNote(dynamic id, String note) async {
    try {
      await db.from('book_collections').update({'note': note}).eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('নোট সেভ করতে ব্যর্থ');
    }
  }
}

// ── Notes (NotesPage.jsx; web-এর localStorage fallback মোবাইলে নেই —
// ব্যর্থ হলে error দেখানো হয়, নীরবে local-এ সেভ হয় না) ─────────────
class NoteService {
  static Future<FetchResult> fetch() async {
    try {
      final data = await db
          .from('notes')
          .select('*')
          .order('created_at', ascending: false);
      return (rows: _rows(data), error: null);
    } catch (_) {
      return (rows: <DbRow>[], error: 'নোট লোড করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> add(Map<String, dynamic> payload) async {
    try {
      await db.from('notes').insert(payload).select();
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('নোট সেভ করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> update(
    dynamic id,
    Map<String, dynamic> payload,
  ) async {
    try {
      await db.from('notes').update(payload).eq('id', id).select();
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('নোট সেভ করতে ব্যর্থ হয়েছে');
    }
  }

  static Future<ServiceResult> delete(dynamic id) async {
    try {
      await db.from('notes').delete().eq('id', id);
      return const ServiceResult.ok();
    } catch (_) {
      return const ServiceResult.error('নোট মুছতে ব্যর্থ হয়েছে');
    }
  }
}

// ── Shared widgets ──────────────────────────────────────────────────
/// সফল/ব্যর্থ toast দেখিয়ে সফল কিনা ফেরত দেয়
bool reportResult(BuildContext context, ServiceResult r, String success) {
  if (r.ok) {
    showSnack(context, success);
    return true;
  }
  showSnack(context, r.errorMessage!, error: true);
  return false;
}

/// Banner-এর সবুজ add বাটন (নতুন এন্ট্রি/নতুন আবেদন/বই যোগ/নতুন নোট)
Widget addEntryButton(String label, VoidCallback onTap) {
  return FilledButton.icon(
    onPressed: onTap,
    icon: const Icon(Icons.add, size: 19),
    label: Text(label),
    style: FilledButton.styleFrom(
      backgroundColor: emerald,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
      textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
    ),
  );
}

/// Pending/Completed ধাঁচের segmented tabs
class SegmentTabs extends StatelessWidget {
  final List<({IconData icon, String label, Color activeColor})> tabs;
  final int index;
  final ValueChanged<int> onChanged;
  const SegmentTabs({
    super.key,
    required this.tabs,
    required this.index,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFEEF2F7),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: borderColor),
      ),
      child: Row(
        children: [
          for (var i = 0; i < tabs.length; i++)
            Expanded(
              child: Material(
                color: i == index ? Colors.white : Colors.transparent,
                borderRadius: BorderRadius.circular(11),
                child: InkWell(
                  onTap: () => onChanged(i),
                  borderRadius: BorderRadius.circular(11),
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 48),
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 11,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          tabs[i].icon,
                          size: 18,
                          color: i == index
                              ? tabs[i].activeColor
                              : const Color(0xFF64748B),
                        ),
                        const SizedBox(width: 6),
                        Flexible(
                          child: Text(
                            tabs[i].label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: i == index
                                  ? tabs[i].activeColor
                                  : const Color(0xFF64748B),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Form dropdown (fieldDecoration ধাঁচে); value '' = বাছাই হয়নি
class FormDropdown extends StatelessWidget {
  final String value;
  final String hint;
  final List<(String, String)> options; // (value, label)
  final ValueChanged<String>? onChanged;
  final String? error;
  const FormDropdown({
    super.key,
    required this.value,
    required this.hint,
    required this.options,
    required this.onChanged,
    this.error,
  });

  @override
  Widget build(BuildContext context) {
    final values = options.map((o) => o.$1).toSet();
    return DropdownButtonFormField<String>(
      initialValue: values.contains(value) ? value : null,
      isExpanded: true,
      decoration: fieldDecoration(hint, error: error),
      hint: Text(
        hint,
        style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 13.5),
      ),
      style: const TextStyle(color: ink, fontSize: 14),
      icon: const Icon(Icons.expand_more, color: muted),
      items: [
        for (final o in options)
          DropdownMenuItem(
            value: o.$1,
            child: Text(o.$2, maxLines: 1, overflow: TextOverflow.ellipsis),
          ),
      ],
      onChanged: onChanged == null ? null : (v) => onChanged!(v ?? ''),
    );
  }
}

/// কার্ডের avatar: সদস্য নম্বর (না থাকলে নামের প্রথম অক্ষর)
Widget initialAvatar(String name, {double size = 44, Object? memberNumber}) {
  final trimmed = name.trim();
  return memberNumberAvatar(
    memberNumber,
    size: size,
    fallback: trimmed.isNotEmpty ? trimmed[0] : 'স',
  );
}

/// তারিখ chip: pending হলে amber, completed হলে সবুজ (web হুবহু)
Widget dateStatusChip(String label, bool isPending) {
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
    decoration: BoxDecoration(
      color: isPending ? const Color(0xFFFEF3C7) : const Color(0xFFDCFCE7),
      borderRadius: BorderRadius.circular(999),
    ),
    child: Text(
      label,
      style: TextStyle(
        color: isPending ? const Color(0xFFB45309) : const Color(0xFF166534),
        fontSize: 11,
        fontWeight: FontWeight.w700,
      ),
    ),
  );
}

/// NewLoanPage ConfirmModal-এর native রূপ (লেখা হুবহু)
Future<bool> confirmAction(
  BuildContext context, {
  required String title,
  required String message,
  required String confirmText,
  bool red = false,
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 60,
            height: 60,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: red ? const Color(0xFFFEF2F2) : const Color(0xFFECFDF5),
              border: Border.all(
                color: red ? const Color(0xFFFECACA) : const Color(0xFFA7F3D0),
                width: 1.5,
              ),
            ),
            child: Icon(
              red ? Icons.warning_amber_outlined : Icons.check_circle_outline,
              size: 29,
              color: red ? danger : emerald,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 17.5,
              fontWeight: FontWeight.w800,
              color: ink,
            ),
          ),
          const SizedBox(height: 7),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 13.5, color: muted, height: 1.6),
          ),
        ],
      ),
      actions: [
        Row(
          children: [
            Expanded(
              child: SizedBox(
                height: 50,
                child: OutlinedButton(
                  onPressed: () => Navigator.of(ctx).pop(false),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF475569),
                    side: const BorderSide(
                      color: Color(0xFFDBE5F0),
                      width: 1.5,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: const Text(
                    'বাতিল',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: SizedBox(
                height: 50,
                child: FilledButton(
                  onPressed: () => Navigator.of(ctx).pop(true),
                  style: FilledButton.styleFrom(
                    backgroundColor: red ? danger : emerald,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: Text(
                    confirmText,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ),
          ],
        ),
      ],
    ),
  );
  return result ?? false;
}

/// Pushed Phase B page-এর অভিন্ন কাঠামো: pull-to-refresh + banner +
/// loading/error/empty অবস্থা। body loading শেষে তৈরি হয়।
class PhaseBPage extends StatelessWidget {
  final String title;
  final String bannerTitle;
  final String bannerSub;
  final List<(String, String)> chips;
  final Widget? bannerAction;
  final bool loading;
  final String? error;
  final VoidCallback onRetry;
  final Future<void> Function() onPullRefresh;
  final List<Widget> children;
  const PhaseBPage({
    super.key,
    required this.title,
    required this.bannerTitle,
    required this.bannerSub,
    this.chips = const [],
    this.bannerAction,
    required this.loading,
    required this.error,
    required this.onRetry,
    required this.onPullRefresh,
    required this.children,
  });

  @override
  Widget build(BuildContext context) {
    return ReportScaffold(
      title: title,
      onRefreshTap: onRetry,
      body: RefreshIndicator(
        color: emerald,
        onRefresh: onPullRefresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            PageBanner(
              title: bannerTitle,
              sub: bannerSub,
              chips: chips,
              action: bannerAction,
            ),
            const SizedBox(height: 16),
            if (loading)
              const LoadingState()
            else if (error != null)
              EmptyState(
                icon: Icons.cloud_off_outlined,
                title: error!,
                sub: 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন',
                action: FilledButton(
                  onPressed: onRetry,
                  style: FilledButton.styleFrom(backgroundColor: emerald),
                  child: const Text('আবার চেষ্টা করুন'),
                ),
              )
            else
              ...children,
          ],
        ),
      ),
    );
  }
}
