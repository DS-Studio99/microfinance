// DueReportPage.jsx, LatePayersPage.jsx, TotalDueAmountPage.jsx port:
// হিসাব/filter/sort/summary হুবহু (web-এর raw-count আচরণসহ)।
import 'package:flutter/material.dart';

import '../logic.dart';
import 'foundation.dart';
import 'vo_screens.dart';

abstract class _ReportScreenState<T extends StatefulWidget> extends State<T> {
  AppData get data;
  RefreshData get onRefresh;
  late AppData localData = data;

  Future<void> refresh() async {
    final fresh = await onRefresh();
    if (fresh != null && mounted) setState(() => localData = fresh);
  }

  void goVo(int voNumber) => openVoDetail(
    context,
    data: localData,
    voNumber: voNumber,
    onRefresh: onRefresh,
    onData: (d) {
      if (mounted) setState(() => localData = d);
    },
  );

  Widget voCard({
    required int voNum,
    required List<DbRow> members,
    required String countLabel,
    String? extraBadge,
    Color accent = emerald,
    required Widget Function(DbRow) rowBuilder,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: VoAccordionCard(
        voNumber: voNum,
        voName: localData.voByNumber(voNum)?['vo_name']?.toString(),
        countLabel: countLabel,
        extraBadge: extraBadge,
        accent: accent,
        onGoToVo: () => goVo(voNum),
        children: [
          for (var i = 0; i < members.length; i++) ...[
            if (i > 0)
              const Divider(height: 1, color: Color(0xFFF1F5F9), indent: 65),
            rowBuilder(members[i]),
          ],
        ],
      ),
    );
  }
}

// ── বকেয়া রিপোর্ট ───────────────────────────────────────────────────
class DueReportScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const DueReportScreen({
    super.key,
    required this.data,
    required this.onRefresh,
  });
  @override
  State<DueReportScreen> createState() => _DueReportScreenState();
}

class _DueReportScreenState extends _ReportScreenState<DueReportScreen> {
  @override
  AppData get data => widget.data;
  @override
  RefreshData get onRefresh => widget.onRefresh;

  @override
  Widget build(BuildContext context) {
    // web: is_due সদস্য loan_payment_date ক্রমে; summary raw count,
    // group-এ disabled VO বাদ, VO সদস্য-সংখ্যা অনুযায়ী।
    final dueMembers =
        localData.members.where((m) => boolOf(m['is_due'])).toList()..sort(
          (a, b) => (a['loan_payment_date'] ?? '').toString().compareTo(
            (b['loan_payment_date'] ?? '').toString(),
          ),
        );
    final activeDue = dueMembers
        .where(localData.isActiveMember)
        .toList();
    final groups = groupMembersByVo(activeDue, byCountDesc: true);
    // web label '15+ দিন' হলেও হিসাব >= ৩০ দিন — আচরণ হুবহু রাখা হয়েছে
    final criticalCount = dueMembers
        .where((m) => (daysOverdue(m['loan_payment_date']) ?? 0) >= 30)
        .length;

    return ReportScaffold(
      title: 'বকেয়া সদস্য রিপোর্ট',
      onRefreshTap: refresh,
      body: RefreshIndicator(
        color: emerald,
        onRefresh: refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            PageBanner(
              title: 'বকেয়া সদস্য রিপোর্ট',
              sub: 'ভিও-ভিত্তিক বকেয়া বিশ্লেষণ',
              chips: [
                ('মোট বকেয়া', bengaliDigits(dueMembers.length)),
                ('15+ দিন বকেয়া', bengaliDigits(criticalCount)),
                ('আক্রান্ত ভিও', bengaliDigits(groups.length)),
              ],
            ),
            const SizedBox(height: 16),
            if (groups.isEmpty)
              const EmptyState(
                icon: Icons.check_circle_outline,
                title: 'কোনো বকেয়া সদস্য নেই!',
                sub: 'সব সদস্যের ঋণ পরিশোধ করা আছে।',
              )
            else ...[
              const Padding(
                padding: EdgeInsets.only(bottom: 12),
                child: Text(
                  'ভিও-ভিত্তিক তালিকা',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: ink,
                  ),
                ),
              ),
              for (final (voNum, mems) in groups)
                voCard(
                  voNum: voNum,
                  members: [...mems]
                    ..sort(
                      (a, b) => (daysOverdue(b['loan_payment_date']) ?? 0)
                          .compareTo(daysOverdue(a['loan_payment_date']) ?? 0),
                    ),
                  countLabel: '${bengaliDigits(mems.length)} জন',
                  extraBadge: () {
                    final maxDays = mems
                        .map((m) => daysOverdue(m['loan_payment_date']) ?? 0)
                        .fold<int>(0, (a, b) => a > b ? a : b);
                    return maxDays > 0
                        ? 'max ${bengaliDigits(maxDays)} দিন'
                        : null;
                  }(),
                  accent: danger,
                  rowBuilder: (m) {
                    final days = daysOverdue(m['loan_payment_date']);
                    return ReportMemberRow(
                      member: m,
                      chips: [
                        if (boolOf(m['is_confirmed']))
                          pillChip(
                            'নিশ্চিত',
                            emerald,
                            icon: Icons.verified_outlined,
                          ),
                        if (boolOf(m['is_called']))
                          pillChip('কল হয়েছে', navy2),
                      ],
                      meta: [
                        if (m['phone_number']?.toString().isNotEmpty ?? false)
                          metaItem(
                            Icons.phone_outlined,
                            m['phone_number'].toString(),
                          ),
                        metaItem(
                          Icons.calendar_today_outlined,
                          formatDateBn(m['loan_payment_date']),
                        ),
                        if (numOf(m['loan_amount']) > 0)
                          metaItem(
                            Icons.attach_money,
                            formatMoney(numOf(m['loan_amount'])),
                            color: const Color(0xFF475569),
                            bold: true,
                          ),
                      ],
                      trailing: days != null ? overdueBadge(days) : null,
                    );
                  },
                ),
            ],
          ],
        ),
      ),
    );
  }
}

// ── নিয়মিত লেটকারী ─────────────────────────────────────────────────
class LatePayersScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const LatePayersScreen({
    super.key,
    required this.data,
    required this.onRefresh,
  });
  @override
  State<LatePayersScreen> createState() => _LatePayersScreenState();
}

class _LatePayersScreenState extends _ReportScreenState<LatePayersScreen> {
  @override
  AppData get data => widget.data;
  @override
  RefreshData get onRefresh => widget.onRefresh;

  @override
  Widget build(BuildContext context) {
    // web: is_late_payer সদস্য; summary raw, group-এ disabled VO বাদ,
    // VO-র ভিতরে extra_amount বেশি আগে।
    final lateMembers = localData.members
        .where((m) => boolOf(m['is_late_payer']))
        .toList();
    final activeLate = lateMembers
        .where(localData.isActiveMember)
        .toList();
    final groups = groupMembersByVo(activeLate, byCountDesc: true);
    final dueLateCount = lateMembers
        .where((m) => boolOf(m['is_due']) || numOf(m['extra_amount']) > 0)
        .length;

    return ReportScaffold(
      title: 'নিয়মিত লেটকারী সদস্য',
      onRefreshTap: refresh,
      body: RefreshIndicator(
        color: emerald,
        onRefresh: refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            PageBanner(
              title: 'নিয়মিত লেটকারী সদস্য',
              sub: 'যে সকল সদস্য নিয়মিত কিস্তি দিতে বিলম্ব করেন তাদের ভিও-ভিত্তিক তালিকা',
              chips: [
                ('মোট লেটকারী', bengaliDigits(lateMembers.length)),
                ('বকেয়া লেটকারী', bengaliDigits(dueLateCount)),
                ('মোট ভিও', bengaliDigits(groups.length)),
                ('মোট বকেয়া পাওনা', formatMoney(sumExtraAmount(lateMembers))),
              ],
            ),
            const SizedBox(height: 16),
            if (groups.isEmpty)
              const EmptyState(
                icon: Icons.schedule_outlined,
                title: 'কোনো লেটকারী সদস্য নেই!',
                sub: 'সিস্টেমে কোনো নিয়মিত লেটকারী সদস্য যুক্ত নেই।',
              )
            else ...[
              const Padding(
                padding: EdgeInsets.only(bottom: 12),
                child: Text(
                  'ভিও-ভিত্তিক লেটকারী তালিকা',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: ink,
                  ),
                ),
              ),
              for (final (voNum, mems) in groups)
                voCard(
                  voNum: voNum,
                  members: [...mems]
                    ..sort(
                      (a, b) =>
                          numOf(b['extra_amount'])
                              .compareTo(numOf(a['extra_amount'])),
                    ),
                  countLabel: '${bengaliDigits(mems.length)} জন',
                  extraBadge: 'বকেয়া: ${formatMoney(sumExtraAmount(mems))}',
                  accent: const Color(0xFFB45309),
                  rowBuilder: (m) => ReportMemberRow(
                    member: m,
                    chips: [
                      pillChip(
                        'লেটকারী',
                        const Color(0xFFB45309),
                        icon: Icons.schedule_outlined,
                      ),
                      if (boolOf(m['is_due'])) pillChip('বকেয়া আছে', danger),
                    ],
                    meta: [
                      if (m['phone_number']?.toString().isNotEmpty ?? false)
                        metaItem(
                          Icons.phone_outlined,
                          m['phone_number'].toString(),
                        ),
                      if (m['village']?.toString().isNotEmpty ?? false)
                        metaItem(
                          Icons.location_on_outlined,
                          m['village'].toString(),
                          wrapText: true,
                        ),
                      if (numOf(m['loan_amount']) > 0)
                        metaItem(
                          Icons.attach_money,
                          formatMoney(numOf(m['loan_amount'])),
                          color: const Color(0xFF475569),
                          bold: true,
                        ),
                    ],
                    trailing: numOf(m['extra_amount']) > 0
                        ? Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 6,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEF2F2),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: const Color(0xFFFECACA),
                              ),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  formatMoney(numOf(m['extra_amount'])),
                                  style: const TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                    color: Color(0xFFB91C1C),
                                    height: 1.15,
                                  ),
                                ),
                                const Text(
                                  'বকেয়া পাওনা',
                                  style: TextStyle(
                                    fontSize: 9.5,
                                    fontWeight: FontWeight.w700,
                                    color: Color(0xFFB91C1C),
                                  ),
                                ),
                              ],
                            ),
                          )
                        : const Icon(
                            Icons.schedule_outlined,
                            color: Color(0xFFD97706),
                            size: 20,
                          ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

// ── টোটাল বাকি পাওনা ────────────────────────────────────────────────
class TotalDueScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const TotalDueScreen({
    super.key,
    required this.data,
    required this.onRefresh,
  });
  @override
  State<TotalDueScreen> createState() => _TotalDueScreenState();
}

class _TotalDueScreenState extends _ReportScreenState<TotalDueScreen> {
  @override
  AppData get data => widget.data;
  @override
  RefreshData get onRefresh => widget.onRefresh;

  String _selectedVo = 'all';

  String _voName(int num) {
    final vo = localData.voByNumber(num);
    final name = vo?['vo_name']?.toString();
    // web vo_name null হলে ফাঁকা দেখায়; এখানে ভিও নম্বর fallback
    return (name != null && name.isNotEmpty)
        ? name
        : 'ভিও ${bengaliDigits(num)}';
  }

  @override
  Widget build(BuildContext context) {
    // web: extra_amount > 0; header/chip count raw, তালিকায় disabled বাদ
    final dueMembers = localData.members
        .where((m) => numOf(m['extra_amount']) > 0)
        .toList();
    final activeDue = dueMembers
        .where(localData.isActiveMember)
        .toList();
    final filtered = _selectedVo == 'all'
        ? activeDue
        : activeDue
              .where(
                (m) => numOf(m['vo_number']).toInt().toString() == _selectedVo,
              )
              .toList();
    final filteredTotal = sumExtraAmount(filtered);
    final groups = groupMembersByVo(filtered);
    // chip তালিকা web-এর মতোই grouped (filtered) থেকে আসে
    final chipGroups = groupMembersByVo(activeDue);

    return ReportScaffold(
      title: 'টোটাল বাকি পাওনা',
      onRefreshTap: refresh,
      body: RefreshIndicator(
        color: emerald,
        onRefresh: refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            PageBanner(
              title: 'টোটাল বাকি পাওনা',
              sub:
                  'মোট ${bengaliDigits(dueMembers.length)} জন সদস্যের বকেয়া রয়েছে',
              chips: [
                (
                  _selectedVo == 'all'
                      ? 'সর্বমোট বকেয়া পরিমাণ'
                      : 'ভিও ${bengaliDigits(_selectedVo)} - বকেয়া পরিমাণ',
                  formatMoney(filteredTotal),
                ),
                ('বকেয়া সদস্য', '${bengaliDigits(filtered.length)} জন'),
                ('ভিও গ্রুপ', bengaliDigits(groups.length)),
              ],
            ),
            const SizedBox(height: 14),
            SizedBox(
              height: 42,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: chipGroups.length + 1,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (context, i) {
                  if (i == 0) {
                    return _filterChip(
                      'সব ভিও (${bengaliDigits(dueMembers.length)})',
                      _selectedVo == 'all',
                      () => setState(() => _selectedVo = 'all'),
                    );
                  }
                  final (voNum, mems) = chipGroups[i - 1];
                  return _filterChip(
                    '${_voName(voNum)} (${bengaliDigits(mems.length)})',
                    _selectedVo == voNum.toString(),
                    () => setState(() => _selectedVo = voNum.toString()),
                  );
                },
              ),
            ),
            const SizedBox(height: 14),
            if (filtered.isEmpty)
              const EmptyState(
                icon: Icons.warning_amber_outlined,
                title: 'কোনো বকেয়া সদস্য পাওয়া যায়নি',
              ),
            for (final (voNum, mems) in groups)
              Container(
                margin: const EdgeInsets.only(bottom: 12),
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
                    Padding(
                      padding: const EdgeInsets.fromLTRB(14, 13, 14, 11),
                      child: Row(
                        children: [
                          Container(
                            width: 38,
                            height: 38,
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [navy, navy2, Color(0xFF0A3D3A)],
                              ),
                              borderRadius: BorderRadius.circular(11),
                            ),
                            child: const Icon(
                              Icons.groups_outlined,
                              color: emeraldLight,
                              size: 19,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    _voName(voNum),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w800,
                                      color: ink,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 7),
                                pillChip(
                                  '${bengaliDigits(mems.length)} জন',
                                  emerald,
                                ),
                              ],
                            ),
                          ),
                          Text(
                            formatMoney(sumExtraAmount(mems)),
                            style: const TextStyle(
                              fontSize: 15.5,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFFB91C1C),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Divider(height: 1, color: Color(0xFFF1F5F9)),
                    for (var i = 0; i < mems.length; i++) ...[
                      if (i > 0)
                        const Divider(
                          height: 1,
                          color: Color(0xFFF1F5F9),
                          indent: 65,
                        ),
                      ReportMemberRow(
                        member: mems[i],
                        meta: [
                          if (mems[i]['village']?.toString().isNotEmpty ??
                              false)
                            metaItem(
                              Icons.location_on_outlined,
                              mems[i]['village'].toString(),
                              wrapText: true,
                            ),
                          metaItem(
                            Icons.phone_outlined,
                            (mems[i]['phone_number']?.toString().isNotEmpty ??
                                    false)
                                ? mems[i]['phone_number'].toString()
                                : 'ফোন নম্বর নেই',
                          ),
                        ],
                        trailing: Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              formatMoney(numOf(mems[i]['extra_amount'])),
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: Color(0xFFB91C1C),
                                height: 1.2,
                              ),
                            ),
                            const SizedBox(height: 3),
                            pillChip('বকেয়া', danger),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _filterChip(String label, bool active, VoidCallback onTap) {
    return ChoiceChip(
      label: Text(label),
      selected: active,
      onSelected: (_) => onTap(),
      showCheckmark: false,
      backgroundColor: Colors.white,
      selectedColor: emerald.withValues(alpha: 0.15),
      side: BorderSide(
        color: active ? emerald.withValues(alpha: 0.55) : borderColor,
      ),
      labelStyle: TextStyle(
        fontSize: 13,
        fontWeight: FontWeight.w700,
        color: active ? emerald : muted,
      ),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
    );
  }
}
