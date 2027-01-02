// KistiReportPage.jsx port: ৭টি রিপোর্ট (আজ/আগামীকাল/৭ দিন +
// ১ম/২য়/চলতি বছর/শেষ), VO grouping/sorting, summary ও search হুবহু।
import 'package:flutter/material.dart';

import '../logic.dart';
import 'foundation.dart';
import 'vo_screens.dart';

class KistiScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  final int tab;
  final void Function(int) onTab;
  const KistiScreen({
    super.key,
    required this.data,
    required this.onRefresh,
    required this.tab,
    required this.onTab,
  });

  @override
  State<KistiScreen> createState() => _KistiScreenState();
}

class _KistiScreenState extends State<KistiScreen> {
  String _search = '';

  static const _tabLabels = [
    'আজ',
    'আগামীকাল',
    '৭ দিন পর',
    '১ম কিস্তি',
    '২য় কিস্তি',
    'চলতি বছর',
    'শেষ কিস্তি',
  ];

  @override
  Widget build(BuildContext context) {
    final tab = widget.tab.clamp(0, 6);
    return RefreshIndicator(
      color: emerald,
      onRefresh: () async => widget.onRefresh(),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          SizedBox(
            height: 42,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _tabLabels.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (context, i) {
                final selected = i == tab;
                return ChoiceChip(
                  label: Text(_tabLabels[i]),
                  selected: selected,
                  onSelected: (_) => widget.onTab(i),
                  showCheckmark: false,
                  backgroundColor: Colors.white,
                  selectedColor: emerald.withValues(alpha: 0.15),
                  side: BorderSide(
                    color: selected
                        ? emerald.withValues(alpha: 0.55)
                        : borderColor,
                  ),
                  labelStyle: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: selected ? emerald : muted,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(999),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 14),
          if (tab <= 2) _dateReport(tab) else _installmentReport(tab),
        ],
      ),
    );
  }

  void _goVo(int voNumber) => openVoDetail(
    context,
    data: widget.data,
    voNumber: voNumber,
    onRefresh: widget.onRefresh,
  );

  // ── তারিখ-ভিত্তিক (আজ/আগামীকাল/৭ দিন) ──────────────────────────
  Widget _dateReport(int tab) {
    final offsets = [0, 1, 7];
    final offset = offsets[tab];
    final configs = [
      (
        title: 'আজকের কিস্তি সংগ্রহ',
        subtitle: 'আজকের নির্ধারিত, সম্ভাব্য এবং সকল বকেয়া কিস্তির তালিকা',
        expected: 'আজ সম্ভাব্য তারিখ',
        regular: 'আজ নির্ধারিত কিস্টি',
        day: 'আজ',
        summaryFirst: 'মোট সংগ্রহ করতে হবে',
        emptyTitle: 'আজ কোনো সদস্যের কিস্তি নেই!',
        emptyText: 'আজকের দিনটি আপনার জন্য ফাঁকা।',
        section: 'ভিও-ভিত্তিক কিস্তির তালিকা',
        accent: const Color(0xFFB45309),
      ),
      (
        title: 'আগামীকালের কিস্তি সংগ্রহ',
        subtitle: 'আগামীকালের নির্ধারিত, সম্ভাব্য এবং সকল বকেয়া কিস্তির তালিকা',
        expected: 'আগামীকাল সম্ভাব্য',
        regular: 'আগামীকাল নির্ধারিত',
        day: 'কাল',
        summaryFirst: 'মোট সংগ্রহ করতে হবে',
        emptyTitle: 'আগামীকাল কোনো সদস্যের কিস্তি নেই!',
        emptyText: 'আগামীকালকের দিনটি আপনার জন্য ফাঁকা।',
        section: 'ভিও-ভিত্তিক কিস্তির তালিকা',
        accent: emerald,
      ),
      (
        title: 'আগামী ৭ দিনের কিস্তি',
        subtitle: 'আগামী ১ সপ্তাহ পর যাদের কিস্তির তারিখ তাদের তালিকা (অ্যাডভান্স মনে করিয়ে দেয়ার জন্য)',
        expected: 'সম্ভাব্য তারিখ',
        regular: 'নির্ধারিত কিস্টি',
        day: '৭ দিন পর',
        summaryFirst: 'মোট কিস্তি (৭ দিন পর)',
        emptyTitle: '৭ দিন পর কোনো কিস্তি নেই!',
        emptyText: 'আগামী সপ্তাহে কোনো সদস্যের কিস্তি সংগ্রহের তারিখ নেই।',
        section: 'ভিও-ভিত্তিক কিস্তির তালিকা (আগামী ৭ দিন)',
        accent: navy2,
      ),
    ];
    final c = configs[tab];
    // web: query-তে cleared বাদ, summary raw তালিকায়, group-এ disabled VO বাদ
    final raw = widget.data.members
        .where((m) => m['loan_cleared_date'] == null)
        .toList();
    final selected = selectDateKistiMembers(raw, offset);
    final filtered = selectDateKistiMembers(
      widget.data.activeKistiMembers,
      offset,
    );
    final groups = groupMembersByVo(filtered, byCountDesc: true);
    final overdueCount = selected
        .where((m) => (daysOverdue(m['loan_payment_date']) ?? 0) > 0)
        .length;
    final target = dhakaDatePlusDays(offset);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PageBanner(
          title: c.title,
          sub: c.subtitle,
          chips: [
            (c.summaryFirst, bengaliDigits(selected.length)),
            ('মোট বকেয়া সদস্য', bengaliDigits(overdueCount)),
            ('মোট ভিও', bengaliDigits(groups.length)),
          ],
        ),
        const SizedBox(height: 16),
        if (selected.isEmpty)
          EmptyState(
            icon: Icons.event_available_outlined,
            title: c.emptyTitle,
            sub: c.emptyText,
          ),
        if (groups.isNotEmpty) ...[
          _sectionLabel(c.section),
          for (final (voNum, mems) in groups)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: _voCard(
                voNum: voNum,
                members: [...mems]
                  ..sort(
                    (a, b) => (daysOverdue(b['loan_payment_date']) ?? 0)
                        .compareTo(daysOverdue(a['loan_payment_date']) ?? 0),
                  ),
                accent: c.accent,
                showMaxBadge: true,
              rowBuilder: (m) => _dateRow(m, target, c),
              ),
            ),
        ],
      ],
    );
  }

  Widget _dateRow(DbRow m, String target, dynamic c) {
    final isExpected = m['expected_payment_date'] == target;
    final isRegular = m['loan_payment_date'] == target;
    final days = daysOverdue(m['loan_payment_date']);
    return ReportMemberRow(
      member: m,
      chips: [
        if (boolOf(m['is_confirmed']))
          pillChip('নিশ্চিত', emerald, icon: Icons.verified_outlined),
        if (boolOf(m['is_called'])) pillChip('কল হয়েছে', navy2),
        if (isExpected) pillChip(c.expected as String, const Color(0xFF047857)),
        if (isRegular) pillChip(c.regular as String, c.accent as Color),
      ],
      meta: [
        if (m['phone_number']?.toString().isNotEmpty ?? false)
          metaItem(Icons.phone_outlined, m['phone_number'].toString()),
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
      trailing: (days != null && !isRegular && !isExpected)
          ? overdueBadge(days)
          : (isExpected || isRegular)
          ? Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: emerald.withValues(alpha: 0.09),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: emerald.withValues(alpha: 0.32)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    isExpected
                        ? Icons.check_circle_outline
                        : Icons.today_outlined,
                    size: 19,
                    color: emerald,
                  ),
                  Text(
                    c.day as String,
                    style: const TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w700,
                      color: emerald,
                    ),
                  ),
                ],
              ),
            )
          : null,
    );
  }

  // ── ক্রম-ভিত্তিক (১ম/২য়/চলতি বছর/শেষ) ───────────────────────────
  Widget _installmentReport(int tab) {
    final year = bengaliDigits(currentYearDhaka());
    final isCurrentYear = tab == 5;
    final isLast = tab == 6;
    final months = switch (tab) {
      3 => 1,
      4 => 2,
      6 => 12,
      _ => 0,
    };

    final List<DbRow> selected;
    if (isCurrentYear) {
      selected = selectCurrentYearKisti(widget.data.activeMembers).members;
    } else {
      selected = selectInstallmentKistiMembers(
        widget.data.activeMembers,
        months,
      );
    }
    // search (useKistiMembers installment family হুবহু)
    final q = _search.toLowerCase();
    final filtered = selected.where((m) {
      if (q.isEmpty) return true;
      return (m['full_name']?.toString().toLowerCase().contains(q) ?? false) ||
          (m['member_number']?.toString().toLowerCase().contains(q) ?? false) ||
          (m['phone_number']?.toString().contains(q) ?? false) ||
          numOf(m['vo_number']).toInt().toString().contains(q);
    }).toList();
    final groups = groupMembersByVo(filtered);
    final totalInstallments = isCurrentYear
        ? filtered.fold<int>(0, (s, m) => s + currentYearCountOf(m))
        : 0;

    final title = switch (tab) {
      3 => '১ম কিস্তি রিপোর্ট',
      4 => '২য় কিস্তি রিপোর্ট',
      5 => '$year সালের কিস্তি রিপোর্ট',
      _ => 'শেষ কিস্তি তালিকা',
    };
    final subtitle = switch (tab) {
      3 => 'ঋণ বিতরণের ১ মাসের ১ম কিস্তির ভিও-ভিত্তিক রিপোর্ট',
      4 => 'ঋণ বিতরণের ২য় মাসের কিস্তির ভিও-ভিত্তিক রিপোর্ট',
      5 => '$year সালে বিতরণ করা ঋণের কিস্তি সংখ্যার ভিও-ভিত্তিক রিপোর্ট',
      _ => 'ঋণ দেওয়ার ১২তম মাসে যাদের শেষ কিস্তি পড়েছে (এই মাসের তালিকায়)',
    };
    final chips = switch (tab) {
      3 => [
        ('১ম কিস্তির সদস্য', bengaliDigits(filtered.length)),
        ('ভিও সংখ্যা', bengaliDigits(groups.length)),
        ('ধাপ', '১ম মাস'),
      ],
      4 => [
        ('২য় কিস্তির সদস্য', bengaliDigits(filtered.length)),
        ('ভিও সংখ্যা', bengaliDigits(groups.length)),
        ('ধাপ', '২য় মাস'),
      ],
      5 => [
        ('$year এ মোট কিস্তি', bengaliDigits(totalInstallments)),
        ('সদস্য সংখ্যা', bengaliDigits(filtered.length)),
        ('ভিও সংখ্যা', bengaliDigits(groups.length)),
      ],
      _ => [
        (
          'এই মাসে শেষ (১২তম) কিস্তির মোট সদস্য',
          '${bengaliDigits(filtered.length)} জন',
        ),
        ('মোট ভিও গ্রুপ', bengaliDigits(groups.length)),
      ],
    };
    final emptyText = switch (tab) {
      3 => '১ম কিস্তির কোনো সদস্য পাওয়া যায়নি',
      4 => '২য় কিস্তির কোনো সদস্য পাওয়া যায়নি',
      5 => '$year সালে কোনো কিস্তি পাওয়া যায়নি',
      _ =>
        _search.isNotEmpty
            ? 'কোনো সদস্য খুঁজে পাওয়া যায়নি'
            : 'এই মাসে কোনো শেষ কিস্তি নেই',
    };

    String badgeOf(DbRow m) {
      if (isCurrentYear) {
        return '$year এ ${bengaliDigits(currentYearCountOf(m))} টি কিস্তি';
      }
      final date = formatDateBn(installmentKistiDate(m, months));
      return switch (tab) {
        3 => '১ম কিস্তি: $date',
        4 => '২য় কিস্তি: $date',
        _ => 'শেষ (১২তম) কিস্তি: $date',
      };
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PageBanner(title: title, sub: subtitle, chips: chips),
        const SizedBox(height: 14),
        SearchField(
          hint: isLast
              ? 'নাম, সদস্য নং, মোবাইল বা ভিও নং দিয়ে খুঁজুন...'
              : 'সদস্যের নাম, নম্বর বা ভিও দিয়ে খুঁজুন...',
          onChanged: (v) => setState(() => _search = v),
        ),
        const SizedBox(height: 14),
        if (groups.isEmpty)
          EmptyState(
            icon: Icons.check_circle_outline,
            title: emptyText,
            sub: isLast
                ? (_search.isNotEmpty
                      ? 'অন্য সার্চ টার্ম চেষ্টা করুন'
                      : 'চলতি মাসে ঋণ নেওয়ার ১২তম মাস শেষ হওয়া কোনো বকেয়া কিস্তি নেই')
                : null,
          ),
        for (final (voNum, mems) in groups)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: _voCard(
              voNum: voNum,
              members: mems,
              accent: isCurrentYear || isLast
                  ? const Color(0xFFB45309)
                  : tab == 4
                  ? emerald
                  : navy2,
              countSuffix: isCurrentYear
                  ? ' (${bengaliDigits(mems.fold<int>(0, (s, m) => s + currentYearCountOf(m)))} কিস্তি)'
                  : '',
              rowBuilder: (m) => ReportMemberRow(
                member: m,
                chips: [
                  if (m['member_number'] != null)
                    pillChip('#${m['member_number']}', emerald),
                  if (m['father_name']?.toString().isNotEmpty ?? false)
                    Text(
                      '(${m['father_name']})',
                      style: const TextStyle(
                        fontSize: 11,
                        color: Color(0xFF94A3B8),
                      ),
                    ),
                ],
                meta: [
                  if (m['phone_number']?.toString().isNotEmpty ?? false)
                    InkWell(
                      onTap: () =>
                          openPhone(context, m['phone_number'].toString()),
                      child: metaItem(
                        Icons.phone_outlined,
                        m['phone_number'].toString(),
                        color: emerald,
                        bold: true,
                      ),
                    ),
                  if (m['loan_disbursement_date'] != null)
                    metaItem(
                      Icons.calendar_today_outlined,
                      'বিতরণ: ${formatDateBn(m['loan_disbursement_date'])}',
                    ),
                ],
                trailing: Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    pillChip(
                      badgeOf(m),
                      isCurrentYear || isLast ? const Color(0xFFB45309) : navy2,
                    ),
                    if (numOf(m['loan_amount']) > 0) ...[
                      const SizedBox(height: 4),
                      Text(
                        formatMoney(numOf(m['loan_amount'])),
                        style: const TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: navy2,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _sectionLabel(String label) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [navy2, Color(0xFF123A6E)],
              ),
              borderRadius: BorderRadius.circular(9),
            ),
            child: const Icon(
              Icons.groups_outlined,
              color: emeraldLight,
              size: 17,
            ),
          ),
          const SizedBox(width: 9),
          Text(
            label,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: ink,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Container(
              height: 1,
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0x88D9C07A), borderColor],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _voCard({
    required int voNum,
    required List<DbRow> members,
    required Color accent,
    required Widget Function(DbRow) rowBuilder,
    String countSuffix = '',
    bool showMaxBadge = false,
  }) {
    final sorted = members;
    final maxDays = !showMaxBadge || sorted.isEmpty
        ? 0
        : (daysOverdue(sorted.first['loan_payment_date']) ?? 0);
    return VoAccordionCard(
      voNumber: voNum,
      voName: widget.data.voByNumber(voNum)?['vo_name']?.toString(),
      countLabel: '${bengaliDigits(members.length)} জন$countSuffix',
      extraBadge: maxDays > 0 ? 'max ${bengaliDigits(maxDays)} দিন' : null,
      accent: accent,
      onGoToVo: () => _goVo(voNum),
      children: [
        for (var i = 0; i < sorted.length; i++) ...[
          if (i > 0)
            const Divider(height: 1, color: Color(0xFFF1F5F9), indent: 65),
          rowBuilder(sorted[i]),
        ],
      ],
    );
  }
}
