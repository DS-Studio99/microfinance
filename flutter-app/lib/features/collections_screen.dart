// CollectionsPage.jsx + CollectionFormModal.jsx + UnwrittenKhataPage.jsx
// port: pending/completed tabs, নতুন এন্ট্রি (status pending), পোস্টিং
// সাবমিট, বই লেখা toggle, delete শুধু canDeleteRow হলে (confirm
// 'মুছে ফেলতে চান?')। Web-এ collection edit নেই — এখানেও নেই।
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../logic.dart';
import 'foundation.dart';
import 'phase_b_common.dart';

class CollectionsScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const CollectionsScreen({
    super.key,
    required this.data,
    required this.onRefresh,
  });

  @override
  State<CollectionsScreen> createState() => _CollectionsScreenState();
}

class _CollectionsScreenState extends State<CollectionsScreen> {
  List<DbRow> _collections = [];
  bool _loading = true;
  String? _error;
  int _tab = 0; // 0 pending, 1 completed

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    final r = await CollectionService.fetch();
    if (!mounted) return;
    setState(() {
      _collections = r.rows;
      _error = r.error;
      _loading = false;
    });
  }

  Future<void> _reloadAll() async {
    await _fetch();
    await widget.onRefresh();
  }

  Future<void> _complete(DbRow c) async {
    final r = await CollectionService.markCompleted(c['id']);
    if (!mounted) return;
    if (reportResult(context, r, 'পোস্টিং সম্পন্ন হয়েছে')) await _reloadAll();
  }

  Future<void> _toggleKhata(DbRow c) async {
    final written = c['khata_written'] != true;
    final r = await CollectionService.updateKhata(c['id'], written);
    if (!mounted) return;
    final msg = written
        ? 'বই লেখা হয়েছে হিসেবে চিহ্নিত'
        : 'বই লেখা হয়নি হিসেবে চিহ্নিত';
    if (reportResult(context, r, msg)) await _reloadAll();
  }

  Future<void> _delete(DbRow c) async {
    final ok = await confirmDialog(
      context,
      title: 'মুছে ফেলতে চান?',
      message: 'এই কালেকশন এন্ট্রিটি মুছে ফেলা হবে।',
      confirmLabel: 'মুছে ফেলুন',
      dangerAction: true,
    );
    if (!ok || !mounted) return;
    final r = await CollectionService.delete(c['id']);
    if (!mounted) return;
    if (reportResult(context, r, 'কালেকশন মুছে ফেলা হয়েছে')) {
      await _reloadAll();
    }
  }

  Future<void> _add() async {
    final saved = await showFormSheet<bool>(
      context,
      (_) => _CollectionForm(data: widget.data),
    );
    if (saved == true) await _reloadAll();
  }

  @override
  Widget build(BuildContext context) {
    final pending = collectionsByStatus(_collections, 'pending');
    final completed = collectionsByStatus(_collections, 'completed');
    final active = _tab == 0 ? pending : completed;
    return PhaseBPage(
      title: 'পোস্টিং ও কালেকশন',
      bannerTitle: 'পোস্টিং ও কালেকশন',
      bannerSub: 'অপেক্ষমাণ কালেকশন এবং পোস্টিং হিস্ট্রি',
      chips: [
        ('পেন্ডিং', _loading ? '...' : '${pending.length}'),
        ('কমপ্লিট', _loading ? '...' : '${completed.length}'),
      ],
      bannerAction: addEntryButton('নতুন এন্ট্রি', _add),
      loading: _loading,
      error: _error,
      onRetry: _fetch,
      onPullRefresh: _reloadAll,
      children: [
        SegmentTabs(
          index: _tab,
          onChanged: (i) => setState(() => _tab = i),
          tabs: [
            (
              icon: Icons.pending_actions_outlined,
              label: 'পেন্ডিং (${pending.length})',
              activeColor: const Color(0xFFB45309),
            ),
            (
              icon: Icons.history,
              label: 'কমপ্লিট হিস্ট্রি',
              activeColor: emerald,
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (active.isEmpty)
          EmptyState(
            icon: Icons.pending_actions_outlined,
            title: 'কোনো ডাটা নেই',
            sub: _tab == 0
                ? 'এই মুহূর্তে কোনো অপেক্ষমাণ কালেকশন নেই'
                : 'কোনো কমপ্লিট হওয়া পোস্টিং হিস্ট্রি নেই',
          )
        else
          for (final c in active) ...[
            _CollectionCard(
              data: c,
              allowDelete: widget.data.canDelete(c),
              onComplete: () => _complete(c),
              onToggleKhata: () => _toggleKhata(c),
              onDelete: () => _delete(c),
            ),
            const SizedBox(height: 14),
          ],
      ],
    );
  }
}

class _CollectionCard extends StatelessWidget {
  final DbRow data;
  final bool allowDelete;
  final VoidCallback onComplete;
  final VoidCallback onToggleKhata;
  final VoidCallback onDelete;
  const _CollectionCard({
    required this.data,
    required this.allowDelete,
    required this.onComplete,
    required this.onToggleKhata,
    required this.onDelete,
  });

  Widget _amountBox(String label, dynamic prev, dynamic current) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFEEF2F7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(fontSize: 11.5, color: Color(0xFF94A3B8)),
          ),
          const SizedBox(height: 3),
          Align(
            alignment: Alignment.centerRight,
            child: Text.rich(
              TextSpan(
                children: [
                  TextSpan(text: '${formatBnNumber(numOf(prev))} ৳ '),
                  TextSpan(
                    text: '+ ${formatBnNumber(numOf(current))} ৳',
                    style: const TextStyle(color: emerald),
                  ),
                ],
              ),
              style: const TextStyle(
                fontSize: 14.5,
                fontWeight: FontWeight.w800,
                color: ink,
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final m = data['members'] is Map
        ? Map<String, dynamic>.from(data['members'] as Map)
        : <String, dynamic>{};
    final isPending = data['status'] == 'pending';
    final khataWritten = data['khata_written'] == true;
    final name = (m['full_name'] ?? 'নাম নেই').toString();
    final vo = (m['vo_number'] ?? data['vo_number'] ?? '').toString();
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: borderColor),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0F0A1628),
            blurRadius: 12,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              height: 3,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: khataWritten
                      ? [emerald, emerald.withValues(alpha: 0.4)]
                      : [const Color(0xFFD97706), gold.withValues(alpha: 0.4)],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      initialAvatar(name, memberNumber: m['member_number']),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              name,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                                color: ink,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text.rich(
                              TextSpan(
                                children: [
                                  TextSpan(
                                    text:
                                        'সদস্য নং: #${m['member_number'] ?? '--'}  •  ',
                                  ),
                                  TextSpan(
                                    text:
                                        'ভিও - ${bengaliDigits(vo.padLeft(2, '0'))}',
                                    style: const TextStyle(
                                      color: emerald,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                              style: const TextStyle(
                                fontSize: 12,
                                color: muted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          dateStatusChip(
                            formatDateBn(data['transaction_date']),
                            isPending,
                          ),
                          const SizedBox(height: 5),
                          pillChip(
                            khataWritten ? 'বই লেখা হয়েছে' : 'বই লেখা হয়নি',
                            khataWritten
                                ? const Color(0xFF047857)
                                : const Color(0xFF92400E),
                            icon: Icons.menu_book_outlined,
                          ),
                        ],
                      ),
                      if (allowDelete)
                        PopupMenuButton<String>(
                          icon: const Icon(Icons.more_vert, color: muted),
                          tooltip: 'কালেকশন অপশন',
                          onSelected: (_) => onDelete(),
                          itemBuilder: (_) => const [
                            PopupMenuItem(
                              value: 'delete',
                              child: Row(
                                children: [
                                  Icon(
                                    Icons.delete_outline,
                                    color: danger,
                                    size: 18,
                                  ),
                                  SizedBox(width: 8),
                                  Text(
                                    'মুছে ফেলুন',
                                    style: TextStyle(color: danger),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _amountBox(
                          'আগের সঞ্চয় / বর্তমান জমা',
                          data['prev_savings'],
                          data['current_savings'],
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _amountBox(
                          'আগের কিস্তি / বর্তমান কিস্তি',
                          data['prev_installment'],
                          data['current_installment'],
                        ),
                      ),
                    ],
                  ),
                  if ((data['bkash_number'] ?? '').toString().isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Container(
                          width: 28,
                          height: 28,
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: const Color(0xFFD1FAE5)),
                          ),
                          child: const Icon(
                            Icons.phone_outlined,
                            color: emerald,
                            size: 15,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'বিকাশ: ${data['bkash_number']}',
                            style: const TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF334155),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      OutlinedButton.icon(
                        onPressed: onToggleKhata,
                        icon: Icon(
                          khataWritten ? Icons.check : Icons.close,
                          size: 16,
                        ),
                        label: Text(khataWritten ? 'হ্যা' : 'না'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: khataWritten
                              ? const Color(0xFF047857)
                              : const Color(0xFF92400E),
                          backgroundColor: khataWritten
                              ? const Color(0xFFECFDF5)
                              : const Color(0xFFFFFBEB),
                          side: BorderSide(
                            color: khataWritten
                                ? const Color(0xFFA7F3D0)
                                : const Color(0xFFFDE68A),
                          ),
                          minimumSize: const Size(0, 46),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                      if (isPending) ...[
                        const SizedBox(width: 8),
                        Expanded(
                          child: FilledButton.icon(
                            onPressed: onComplete,
                            icon: const Icon(
                              Icons.check_circle_outline,
                              size: 17,
                            ),
                            label: const Text('পোস্টিং সাবমিট'),
                            style: FilledButton.styleFrom(
                              backgroundColor: emerald,
                              minimumSize: const Size(0, 46),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ],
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

// ── CollectionFormModal port ────────────────────────────────────────
class _CollectionForm extends StatefulWidget {
  final AppData data;
  const _CollectionForm({required this.data});

  @override
  State<_CollectionForm> createState() => _CollectionFormState();
}

class _CollectionFormState extends State<_CollectionForm> {
  String _voNumber = '';
  String _memberId = '';
  String _date = todayDhaka();
  String _khata = 'না';
  bool _saving = false;
  final _prevSavings = TextEditingController();
  final _currentSavings = TextEditingController();
  final _prevInstallment = TextEditingController();
  final _currentInstallment = TextEditingController();
  final _bkash = TextEditingController();

  @override
  void dispose() {
    for (final c in [
      _prevSavings,
      _currentSavings,
      _prevInstallment,
      _currentInstallment,
      _bkash,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  List<DbRow> get _voMembers {
    if (_voNumber.isEmpty) return [];
    final list =
        widget.data.members
            .where((m) => m['vo_number'].toString() == _voNumber)
            .toList()
          ..sort(
            (a, b) => (a['full_name'] ?? '').toString().compareTo(
              (b['full_name'] ?? '').toString(),
            ),
          );
    return list;
  }

  Future<void> _submit() async {
    if (_memberId.isEmpty) {
      showSnack(context, 'সদস্য নির্বাচন করুন', error: true);
      return;
    }
    setState(() => _saving = true);
    final payload = collectionFormPayload({
      'member_id': _memberId,
      'transaction_date': _date,
      'prev_savings': _prevSavings.text,
      'current_savings': _currentSavings.text,
      'prev_installment': _prevInstallment.text,
      'current_installment': _currentInstallment.text,
      'bkash_number': _bkash.text,
      'khata_written': _khata,
    });
    final r = await CollectionService.add(payload);
    if (!mounted) return;
    setState(() => _saving = false);
    if (reportResult(context, r, 'কালেকশন সফলভাবে সেভ হয়েছে')) {
      Navigator.of(context).pop(true);
    }
  }

  Widget _moneyField(String label, TextEditingController c) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FormFieldLabel(label),
        TextField(
          controller: c,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          inputFormatters: [
            FilteringTextInputFormatter.allow(RegExp(r'[0-9.]')),
          ],
          decoration: fieldDecoration('০.০০'),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final activeVos = widget.data.voGroups
        .where((vo) => !boolOf(vo['is_disabled']))
        .toList();
    return FormSheet(
      title: 'নতুন কালেকশন এন্ট্রি',
      subtitle: 'সঞ্চয় ও কিস্তির জমা পোস্টিং',
      icon: Icons.pending_actions_outlined,
      saving: _saving,
      savingLabel: 'সেভ হচ্ছে...',
      submitLabel: 'সেভ করুন',
      onCancel: () => Navigator.of(context).pop(false),
      onSubmit: _submit,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const FormFieldLabel(
                    'ভিও নম্বর নির্বাচন করুন',
                    required: true,
                  ),
                  FormDropdown(
                    value: _voNumber,
                    hint: 'বাছাই করুন',
                    options: [
                      for (final vo in activeVos)
                        (
                          vo['vo_number'].toString(),
                          'ভিও - ${vo['vo_number'].toString().padLeft(2, '0')}${(vo['vo_name'] ?? '').toString().isNotEmpty ? ' (${vo['vo_name']})' : ''}',
                        ),
                    ],
                    onChanged: (v) => setState(() {
                      _voNumber = v;
                      _memberId = '';
                    }),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const FormFieldLabel('সদস্য নির্বাচন করুন', required: true),
                  FormDropdown(
                    value: _memberId,
                    hint: 'বাছাই করুন',
                    options: [
                      for (final m in _voMembers)
                        (
                          m['id'].toString(),
                          '${m['full_name']}${(m['member_number'] ?? '').toString().isNotEmpty ? ' (#${m['member_number']})' : ''}',
                        ),
                    ],
                    onChanged: _voNumber.isEmpty
                        ? null
                        : (v) => setState(() => _memberId = v),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        const FormFieldLabel('টাকা জমার তারিখ', required: true),
        DateField(value: _date, onChanged: (v) => setState(() => _date = v)),
        const SizedBox(height: 16),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: _moneyField('আগের মোট সঞ্চয়', _prevSavings)),
            const SizedBox(width: 12),
            Expanded(child: _moneyField('বর্তমান জমার সঞ্চয়', _currentSavings)),
          ],
        ),
        const SizedBox(height: 16),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: _moneyField('আগের মোট কিস্তি', _prevInstallment)),
            const SizedBox(width: 12),
            Expanded(
              child: _moneyField('বর্তমান জমার কিস্তি', _currentInstallment),
            ),
          ],
        ),
        const SizedBox(height: 16),
        const FormFieldLabel('বিকাশ / অন্যান্য মোবাইল নম্বর (যদি থাকে)'),
        TextField(
          controller: _bkash,
          keyboardType: TextInputType.phone,
          decoration: fieldDecoration('যেমন: ০১৭...'),
        ),
        const SizedBox(height: 16),
        const FormFieldLabel('বই লেখা হয়েছে?', required: true),
        FormDropdown(
          value: _khata,
          hint: 'বাছাই করুন',
          options: const [
            ('না', 'না — বই লেখা হয়নি'),
            ('হ্যা', 'হ্যা — বই লেখা হয়েছে'),
          ],
          onChanged: (v) => setState(() => _khata = v),
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}

// ── UnwrittenKhataPage port ─────────────────────────────────────────
class UnwrittenKhataScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const UnwrittenKhataScreen({
    super.key,
    required this.data,
    required this.onRefresh,
  });

  @override
  State<UnwrittenKhataScreen> createState() => _UnwrittenKhataScreenState();
}

class _UnwrittenKhataScreenState extends State<UnwrittenKhataScreen> {
  List<DbRow> _collections = [];
  bool _loading = true;
  String? _error;
  String? _expandedVo;
  String _query = '';
  int _searchReset = 0;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    final r = await CollectionService.fetch();
    if (!mounted) return;
    setState(() {
      _collections = r.rows;
      _error = r.error;
      _loading = false;
    });
  }

  Future<void> _reloadAll() async {
    await _fetch();
    await widget.onRefresh();
  }

  Future<void> _markWritten(DbRow c) async {
    final r = await CollectionService.updateKhata(c['id'], true);
    if (!mounted) return;
    if (reportResult(context, r, 'বই লেখা হয়েছে হিসেবে চিহ্নিত')) {
      await _reloadAll();
    }
  }

  @override
  Widget build(BuildContext context) {
    final total = unwrittenKhataOf(_collections).length;
    final q = _query.trim();
    final groups = unwrittenKhataByVo(_collections)
        .map(
          (g) => (
            g.$1,
            g.$2.where((c) => khataSearchMatch(g.$1, c, _query)).toList(),
          ),
        )
        .where((g) => g.$2.isNotEmpty)
        .toList();
    final visibleCount = groups.fold(0, (s, g) => s + g.$2.length);

    return PhaseBPage(
      title: 'বই লেখা হয়নি',
      bannerTitle: 'বই লেখা হয়নি এমন সদস্য',
      bannerSub: 'টাকা দিয়েছেন কিন্তু বইয়ে এন্ট্রি হয়নি',
      chips: [('জন বাকি', _loading ? '...' : '$total')],
      loading: _loading,
      error: _error,
      onRetry: _fetch,
      onPullRefresh: _reloadAll,
      children: [
        if (total > 0) ...[
          Row(
            children: [
              Expanded(
                child: SearchField(
                  key: ValueKey(_searchReset),
                  hint: 'নাম, সদস্য নং, মোবাইল বা ভিও দিয়ে খুঁজুন...',
                  onChanged: (v) => setState(() => _query = v),
                ),
              ),
              if (_query.isNotEmpty)
                IconButton(
                  icon: const Icon(Icons.close, color: muted),
                  tooltip: 'খোঁজ মুছুন',
                  onPressed: () => setState(() {
                    _query = '';
                    _searchReset++;
                  }),
                ),
            ],
          ),
          const SizedBox(height: 14),
        ],
        if (total == 0)
          const EmptyState(
            icon: Icons.check_circle_outline,
            title: 'সব বই আপডেট!',
            sub: 'কোনো বাকি এন্ট্রি নেই। সকল সদস্যের বই লেখা হয়েছে।',
          )
        else if (groups.isEmpty)
          const EmptyState(
            icon: Icons.search,
            title: 'কোনো সদস্য পাওয়া যায়নি',
            sub: 'অন্য নাম বা নম্বর দিয়ে আবার খুঁজুন',
          )
        else ...[
          if (q.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Text.rich(
                TextSpan(
                  children: [
                    const TextSpan(text: 'খোঁজে '),
                    TextSpan(
                      text: '$visibleCount জন',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        color: ink,
                      ),
                    ),
                    const TextSpan(text: ' সদস্য পাওয়া গেছে'),
                  ],
                ),
                style: const TextStyle(fontSize: 12.5, color: muted),
              ),
            ),
          for (final (vo, members) in groups) ...[
            _voGroup(vo, members, q.isNotEmpty),
            const SizedBox(height: 14),
          ],
        ],
      ],
    );
  }

  Widget _voGroup(String vo, List<DbRow> members, bool searching) {
    final expanded = searching || _expandedVo == vo;
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: borderColor),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0F0A1628),
            blurRadius: 12,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          InkWell(
            onTap: () =>
                setState(() => _expandedVo = _expandedVo == vo ? null : vo),
            borderRadius: BorderRadius.vertical(
              top: const Radius.circular(18),
              bottom: Radius.circular(expanded ? 0 : 18),
            ),
            child: Container(
              padding: const EdgeInsets.fromLTRB(14, 13, 12, 13),
              decoration: BoxDecoration(
                gradient: expanded
                    ? const LinearGradient(
                        colors: [Color(0xFF0A1628), navy2, Color(0xFF0A3D3A)],
                      )
                    : null,
                borderRadius: BorderRadius.vertical(
                  top: const Radius.circular(18),
                  bottom: Radius.circular(expanded ? 0 : 18),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      gradient: expanded
                          ? null
                          : const LinearGradient(
                              colors: [Color(0xFF0D1F3C), Color(0xFF123A6E)],
                            ),
                      color: expanded ? emerald.withValues(alpha: 0.16) : null,
                      borderRadius: BorderRadius.circular(13),
                    ),
                    child: const Icon(
                      Icons.groups_outlined,
                      color: emeraldLight,
                      size: 23,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'ভিও - ${bengaliDigits(vo.padLeft(2, '0'))}',
                          style: TextStyle(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w800,
                            color: expanded ? Colors.white : ink,
                          ),
                        ),
                        Text(
                          '${members.length} জনের বই বাকি',
                          style: TextStyle(
                            fontSize: 12,
                            color: expanded ? const Color(0xB8FFFFFF) : muted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  pillChip('${members.length}', const Color(0xFFB45309)),
                  const SizedBox(width: 4),
                  Icon(
                    expanded ? Icons.expand_less : Icons.expand_more,
                    color: expanded ? Colors.white : muted,
                  ),
                ],
              ),
            ),
          ),
          if (expanded)
            for (final c in members) ...[
              const Divider(height: 1, color: Color(0xFFF1F5F9)),
              _memberRow(c),
            ],
        ],
      ),
    );
  }

  Widget _memberRow(DbRow c) {
    final m = c['members'] is Map
        ? Map<String, dynamic>.from(c['members'] as Map)
        : <String, dynamic>{};
    final name = (m['full_name'] ?? 'নাম নেই').toString();
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              initialAvatar(name, size: 42, memberNumber: m['member_number']),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      style: const TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w700,
                        color: ink,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Wrap(
                      spacing: 10,
                      runSpacing: 3,
                      children: [
                        metaItem(
                          Icons.badge_outlined,
                          'সদস্য নং: #${m['member_number'] ?? '--'}',
                        ),
                        metaItem(
                          Icons.calendar_today_outlined,
                          formatDateBn(c['transaction_date']),
                        ),
                        if ((c['bkash_number'] ?? '').toString().isNotEmpty)
                          metaItem(
                            Icons.phone_outlined,
                            '${c['bkash_number']}',
                            color: const Color(0xFFBE123C),
                            bold: true,
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text.rich(
                    TextSpan(
                      children: [
                        const TextSpan(text: 'সঞ্চয়: '),
                        TextSpan(
                          text:
                              '${formatBnNumber(numOf(c['current_savings']))} ৳',
                          style: const TextStyle(
                            color: emerald,
                            fontWeight: FontWeight.w800,
                            fontSize: 14.5,
                          ),
                        ),
                      ],
                    ),
                    style: const TextStyle(fontSize: 12, color: muted),
                  ),
                  Text.rich(
                    TextSpan(
                      children: [
                        const TextSpan(text: 'কিস্তি: '),
                        TextSpan(
                          text:
                              '${formatBnNumber(numOf(c['current_installment']))} ৳',
                          style: const TextStyle(
                            color: ink,
                            fontWeight: FontWeight.w800,
                            fontSize: 14.5,
                          ),
                        ),
                      ],
                    ),
                    style: const TextStyle(fontSize: 12, color: muted),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 10),
          FilledButton.icon(
            onPressed: () => _markWritten(c),
            icon: const Icon(Icons.bookmark_add_outlined, size: 17),
            label: const Text('বই লেখা হয়েছে'),
            style: FilledButton.styleFrom(
              backgroundColor: emerald,
              minimumSize: const Size(0, 44),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
