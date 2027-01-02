// MemberCard.jsx port: ownership-gated edit/delete menu, confirm-সহ
// toggle chip (বকেয়া/কল/লেটকারী/নিশ্চিত), পরিশোধ, ফোন/WhatsApp/IMO।
import 'package:flutter/material.dart';

import '../logic.dart';
import 'foundation.dart';
import 'member_form.dart';

/// সদস্য action-এর অভিন্ন wiring: service → toast → refresh।
/// Pushed screen-এ [onData] দিয়ে local data হালনাগাদ হয়।
class MemberOps {
  final BuildContext context;
  final AppData data;
  final RefreshData onRefresh;
  final void Function(AppData)? onData;
  const MemberOps({
    required this.context,
    required this.data,
    required this.onRefresh,
    this.onData,
  });

  Future<void> _after() async {
    final fresh = await onRefresh();
    if (fresh != null) onData?.call(fresh);
  }

  Future<void> add({int? defaultVoNumber}) async {
    final done = await showMemberForm(
      context,
      data: data,
      defaultVoNumber: defaultVoNumber,
    );
    if (done) await _after();
  }

  Future<void> edit(DbRow member) async {
    final done = await showMemberForm(context, data: data, editData: member);
    if (done) await _after();
  }

  Future<void> delete(DbRow member) async {
    final ok = await confirmDeleteMember(
      context,
      member['full_name']?.toString(),
    );
    if (!ok) return;
    final result = await MemberService.delete(member['id']);
    if (!context.mounted) return;
    if (result.ok) {
      showSnack(context, 'সদস্য সফলভাবে মুছে ফেলা হয়েছে');
      await _after();
    } else {
      showSnack(context, result.errorMessage!, error: true);
    }
  }

  Future<void> toggle(DbRow member, String field, bool value) async {
    final result = await MemberService.quickUpdate(member['id'], field, value);
    if (!context.mounted) return;
    if (result.ok) {
      showSnack(context, quickUpdateToast(field, value));
      await _after();
    } else {
      showSnack(context, result.errorMessage!, error: true);
    }
  }

  Future<void> markPaid(DbRow member) async {
    final result = await MemberService.markPaid(member['id']);
    if (!context.mounted) return;
    if (result.ok) {
      showSnack(context, 'কিস্তি সফলভাবে পরিশোধিত হয়েছে');
      await _after();
    } else {
      showSnack(context, result.errorMessage!, error: true);
    }
  }
}

class MemberCard extends StatelessWidget {
  final DbRow member;
  final AppData data;
  final MemberOps ops;
  const MemberCard({
    super.key,
    required this.member,
    required this.data,
    required this.ops,
  });

  @override
  Widget build(BuildContext context) {
    final m = member;
    final name = (m['full_name'] ?? '').toString();
    final today = todayDhaka();
    final isToday = m['loan_payment_date'] == today;
    final overdueDays = daysOverdue(m['loan_payment_date']);
    final hasExtra = numOf(m['extra_amount']) > 0;
    final hasCleared = m['loan_cleared_date'] != null;
    final hasExpected = m['expected_payment_date'] != null;
    final isPaidToday = m['last_paid_date'] == today;
    final phones = [
      m['phone_number'],
      m['phone_number_2'],
      m['phone_number_3'],
    ].where((p) => p != null && p.toString().isNotEmpty).toList();
    final allowEdit = data.canEdit(m);
    final allowDelete = data.canDelete(m);

    final statusColor = hasCleared
        ? emerald
        : isPaidToday
        ? const Color(0xFF10B981)
        : isToday
        ? const Color(0xFFD97706)
        : (overdueDays != null && boolOf(m['is_due']))
        ? danger
        : null;
    final statusLabel = hasCleared
        ? 'পরিশোধিত'
        : isPaidToday
        ? 'আজ পরিশোধ'
        : isToday
        ? 'আজ নির্ধারণ'
        : (overdueDays != null && boolOf(m['is_due']))
        ? '+${bengaliDigits(overdueDays)} দিন'
        : null;
    final overdue = overdueDays != null && boolOf(m['is_due']);

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: statusColor?.withValues(alpha: 0.4) ?? borderColor,
          width: statusColor != null ? 1.4 : 1,
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0F0D2B52),
            blurRadius: 10,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            height: 3,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: statusColor != null
                    ? [statusColor, statusColor.withValues(alpha: 0.55)]
                    : const [navy2, emerald, gold],
              ),
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(16),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    memberNumberAvatar(
                      m['member_number'],
                      size: 42,
                      fallback: name.trim().isNotEmpty ? name.trim()[0] : '?',
                    ),
                    const SizedBox(width: 11),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Flexible(
                                child: Text(
                                  name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                    color: ink,
                                  ),
                                ),
                              ),
                              if (boolOf(m['is_confirmed'])) ...[
                                const SizedBox(width: 5),
                                const Icon(
                                  Icons.verified,
                                  size: 15,
                                  color: Color(0xFF10B981),
                                ),
                              ],
                            ],
                          ),
                          if (m['father_name']?.toString().isNotEmpty ??
                              false)
                            Padding(
                              padding: const EdgeInsets.only(top: 2),
                              child: Text(
                                'স্বামী/পিতা: ${m['father_name']}',
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  color: muted,
                                  height: 1.45,
                                ),
                              ),
                            ),
                          if (m['village']?.toString().isNotEmpty ?? false)
                            Padding(
                              padding: const EdgeInsets.only(top: 3),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Padding(
                                    padding: EdgeInsets.only(top: 2),
                                    child: Icon(
                                      Icons.location_on_outlined,
                                      size: 12.5,
                                      color: Color(0xFF94A3B8),
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                  Expanded(
                                    child: Text(
                                      m['village'].toString(),
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        color: muted,
                                        height: 1.45,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          const SizedBox(height: 6),
                          Wrap(
                            spacing: 6,
                            runSpacing: 5,
                            children: [
                              pillChip(
                                'VO-${numOf(m['vo_number']).toInt().toString().padLeft(2, '0')}',
                                navy2,
                              ),
                              if (m['member_number'] != null)
                                pillChip('#${m['member_number']}', emerald),
                              if (statusLabel != null && statusColor != null)
                                pillChip(statusLabel, statusColor),
                            ],
                          ),
                        ],
                      ),
                    ),
                    if (allowEdit || allowDelete)
                      PopupMenuButton<String>(
                        icon: const Icon(
                          Icons.more_vert,
                          color: muted,
                          size: 20,
                        ),
                        tooltip: 'সদস্যের অপশন',
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(13),
                        ),
                        onSelected: (v) {
                          if (v == 'edit') ops.edit(m);
                          if (v == 'delete') ops.delete(m);
                        },
                        itemBuilder: (_) => [
                          if (allowEdit)
                            const PopupMenuItem(
                              value: 'edit',
                              child: Row(
                                children: [
                                  Icon(
                                    Icons.edit_outlined,
                                    size: 17,
                                    color: navy2,
                                  ),
                                  SizedBox(width: 8),
                                  Text('সম্পাদনা'),
                                ],
                              ),
                            ),
                          if (allowDelete)
                            const PopupMenuItem(
                              value: 'delete',
                              child: Row(
                                children: [
                                  Icon(
                                    Icons.delete_outline,
                                    size: 17,
                                    color: Color(0xFFB91C1C),
                                  ),
                                  SizedBox(width: 8),
                                  Text(
                                    'মুছে ফেলুন',
                                    style: TextStyle(color: Color(0xFFB91C1C)),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                  ],
                ),
                if (phones.isNotEmpty) ...[
                  const SizedBox(height: 11),
                  for (final phone in phones)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 5),
                      child: Row(
                        children: [
                          InkWell(
                            onTap: () => openPhone(context, phone.toString()),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.phone_outlined,
                                  size: 14,
                                  color: emerald,
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  phone.toString(),
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w600,
                                    color: emerald,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 10),
                          InkWell(
                            onTap: () =>
                                openWhatsApp(context, phone.toString()),
                            child: pillChip(
                              'WhatsApp',
                              const Color(0xFF16A34A),
                              icon: Icons.chat_outlined,
                            ),
                          ),
                          const SizedBox(width: 6),
                          InkWell(
                            onTap: () => openImo(context, phone.toString()),
                            child: pillChip('imo', const Color(0xFF0369A1)),
                          ),
                        ],
                      ),
                    ),
                ],
                const SizedBox(height: 9),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 11,
                    vertical: 9,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(11),
                    border: Border.all(color: const Color(0xFFEDF2F7)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'ঋণ (মাসিক কিস্তি)',
                              style: TextStyle(
                                fontSize: 10.5,
                                color: Color(0xFF94A3B8),
                              ),
                            ),
                            Text.rich(
                              TextSpan(
                                children: [
                                  TextSpan(
                                    text: formatMoney(numOf(m['loan_amount'])),
                                    style: const TextStyle(
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w800,
                                      color: navy2,
                                    ),
                                  ),
                                  if (numOf(m['loan_amount']) > 0)
                                    TextSpan(
                                      text:
                                          ' (${formatMoney(monthlyKisti(m))})',
                                      style: const TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w800,
                                        color: emerald,
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            'কিস্তির তারিখ',
                            style: TextStyle(
                              fontSize: 10.5,
                              color: overdue ? danger : const Color(0xFF94A3B8),
                            ),
                          ),
                          Text(
                            formatDateBn(m['loan_payment_date']),
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: overdue ? danger : const Color(0xFF1E293B),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                if (hasExpected ||
                    m['loan_disbursement_date'] != null ||
                    hasCleared) ...[
                  const SizedBox(height: 7),
                  Text(
                    hasExpected
                        ? 'সম্ভাব্য: ${formatDateBn(m['expected_payment_date'])}'
                        : m['loan_disbursement_date'] != null
                        ? 'বিতরণ: ${formatDateBn(m['loan_disbursement_date'])}'
                        : 'পরিশোধ: ${formatDateBn(m['loan_cleared_date'])}',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: hasExpected
                          ? const Color(0xFF0369A1)
                          : const Color(0xFF047857),
                    ),
                  ),
                ],
                if (hasExtra) ...[
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 7,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFFBEB),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFFDE68A)),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.currency_exchange_outlined,
                          size: 14,
                          color: Color(0xFFD97706),
                        ),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            'অতিরিক্ত: ${formatMoney(numOf(m['extra_amount']))}',
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF92400E),
                            ),
                          ),
                        ),
                        if (m['extra_amount_date'] != null)
                          Text(
                            formatDateBn(m['extra_amount_date']),
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFFB45309),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
                if (m['extra_amount_note']?.toString().isNotEmpty ?? false) ...[
                  const SizedBox(height: 7),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 7,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFFBEB),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFFEF3C7)),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(
                          Icons.notes_outlined,
                          size: 13,
                          color: Color(0xFFB45309),
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            m['extra_amount_note'].toString(),
                            style: const TextStyle(
                              fontSize: 11.5,
                              color: Color(0xFF78350F),
                              height: 1.5,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 11),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    _ToggleChip(
                      on: boolOf(m['is_due']),
                      color: danger,
                      icon: boolOf(m['is_due'])
                          ? Icons.cancel_outlined
                          : Icons.check_circle_outline,
                      label: boolOf(m['is_due']) ? 'বকেয়া' : 'বকেয়া মুক্ত',
                      confirmMsg: boolOf(m['is_due'])
                          ? 'বকেয়া পরিষ্কার করবেন?'
                          : 'বকেয়া হিসেবে চিহ্নিত করবেন?',
                      onConfirm: () =>
                          ops.toggle(m, 'is_due', !boolOf(m['is_due'])),
                    ),
                    _ToggleChip(
                      on: boolOf(m['is_called']),
                      color: const Color(0xFF0369A1),
                      icon: boolOf(m['is_called'])
                          ? Icons.phone_outlined
                          : Icons.phone_disabled_outlined,
                      label: boolOf(m['is_called']) ? 'কলড' : 'কল হয়নি',
                      confirmMsg: boolOf(m['is_called'])
                          ? 'কলের চিহ্ন সরাবেন?'
                          : 'কল সম্পন্ন হিসেবে চিহ্নিত করবেন?',
                      onConfirm: () =>
                          ops.toggle(m, 'is_called', !boolOf(m['is_called'])),
                    ),
                    _ToggleChip(
                      on: boolOf(m['is_late_payer']),
                      color: danger,
                      icon: Icons.schedule_outlined,
                      label: boolOf(m['is_late_payer']) ? 'লেটকারী' : 'নিয়মিত',
                      confirmMsg: boolOf(m['is_late_payer'])
                          ? 'লেটকারীর তালিকা থেকে সরাবেন?'
                          : 'নিয়মিত লেটকারী হিসেবে চিহ্নিত করবেন?',
                      onConfirm: () => ops.toggle(
                        m,
                        'is_late_payer',
                        !boolOf(m['is_late_payer']),
                      ),
                    ),
                    _ToggleChip(
                      on: boolOf(m['is_confirmed']),
                      color: emerald,
                      icon: Icons.verified_outlined,
                      label: 'নিশ্চিত',
                      confirmMsg: boolOf(m['is_confirmed'])
                          ? 'নিশ্চিত মার্ক সরাবেন?'
                          : 'নিশ্চিত পাবো হিসেবে চিহ্নিত করবেন?',
                      onConfirm: () => ops.toggle(
                        m,
                        'is_confirmed',
                        !boolOf(m['is_confirmed']),
                      ),
                    ),
                    if ((m['loan_payment_date'] != null ||
                            m['expected_payment_date'] != null) &&
                        !hasCleared)
                      _ToggleChip(
                        on: true,
                        filled: true,
                        color: navy2,
                        icon: Icons.check_circle_outline,
                        label: 'পরিশোধ',
                        confirmMsg: 'কিস্তি পরিশোধ নিশ্চিত করবেন? তারিখ আগামী মাসের জন্য আপডেট হবে।',
                        onConfirm: () => ops.markPaid(m),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// ToggleWithConfirm/ActionWithConfirm: চাপ দিলে আগে নিশ্চিতকরণ।
class _ToggleChip extends StatelessWidget {
  final bool on;
  final bool filled;
  final Color color;
  final IconData icon;
  final String label;
  final String confirmMsg;
  final VoidCallback onConfirm;
  const _ToggleChip({
    required this.on,
    this.filled = false,
    required this.color,
    required this.icon,
    required this.label,
    required this.confirmMsg,
    required this.onConfirm,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: filled
          ? navy2
          : on
          ? color.withValues(alpha: 0.09)
          : const Color(0xFFF8FAFC),
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: () async {
          final ok = await confirmDialog(
            context,
            title: 'নিশ্চিত করুন',
            message: confirmMsg,
            confirmLabel: 'হ্যাঁ',
          );
          if (ok) onConfirm();
        },
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
              color: filled
                  ? navy2
                  : on
                  ? color.withValues(alpha: 0.35)
                  : const Color(0xFFE2E8F0),
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 13,
                color: filled
                    ? Colors.white
                    : on
                    ? color
                    : muted,
              ),
              const SizedBox(width: 4),
              Text(
                label,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: filled
                      ? Colors.white
                      : on
                      ? color
                      : muted,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
