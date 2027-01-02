// NewLoanPage.jsx + LoanFormModal.jsx port: pending/completed tabs,
// ২ ধাপের form (লোন আবেদন/সঞ্চয় উত্তোলন, VO→সদস্য autofill),
// কমপ্লিট/মুছে ফেলার confirm, edit/delete ownership gating।
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../logic.dart';
import 'foundation.dart';
import 'phase_b_common.dart';

class LoansScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const LoansScreen({super.key, required this.data, required this.onRefresh});

  @override
  State<LoansScreen> createState() => _LoansScreenState();
}

class _LoansScreenState extends State<LoansScreen> {
  List<DbRow> _loans = [];
  bool _loading = true;
  String? _error;
  int _tab = 0;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    final r = await LoanService.fetch();
    if (!mounted) return;
    setState(() {
      _loans = r.rows;
      _error = r.error;
      _loading = false;
    });
  }

  Future<void> _reloadAll() async {
    await _fetch();
    await widget.onRefresh();
  }

  Future<void> _openForm([DbRow? edit]) async {
    final saved = await showFormSheet<bool>(
      context,
      (_) => _LoanForm(data: widget.data, editData: edit),
    );
    if (saved == true) await _reloadAll();
  }

  Future<void> _complete(DbRow loan) async {
    final ok = await confirmAction(
      context,
      title: 'আবেদন সম্পন্ন করুন',
      message:
          '"${loan['member_name']}"-এর লোন আবেদনটি কি কমপ্লিট হিস্ট্রিতে পাঠাতে চান?',
      confirmText: 'হ্যাঁ, সম্পন্ন করুন',
    );
    if (!ok || !mounted) return;
    final r = await LoanService.complete(loan['id']);
    if (!mounted) return;
    if (reportResult(context, r, 'আবেদনটি কমপ্লিট হিস্ট্রিতে পাঠানো হয়েছে')) {
      await _reloadAll();
    }
  }

  Future<void> _delete(DbRow loan) async {
    final ok = await confirmAction(
      context,
      title: 'আবেদন মুছে ফেলুন',
      message:
          'আপনি কি নিশ্চিত যে "${loan['member_name']}"-এর লোন আবেদনটি মুছে ফেলতে চান?',
      confirmText: 'হ্যাঁ, মুছুন',
      red: true,
    );
    if (!ok || !mounted) return;
    final r = await LoanService.delete(loan['id']);
    if (!mounted) return;
    if (reportResult(context, r, 'আবেদনটি মুছে ফেলা হয়েছে')) {
      await _reloadAll();
    }
  }

  @override
  Widget build(BuildContext context) {
    final pending = loansByStatus(_loans, 'pending');
    final completed = loansByStatus(_loans, 'completed');
    final active = _tab == 0 ? pending : completed;
    return PhaseBPage(
      title: 'লোন আবেদনসমূহ',
      bannerTitle: 'লোন আবেদনসমূহ',
      bannerSub: 'নতুন লোন আবেদন ও হিস্ট্রি',
      chips: [
        ('অপেক্ষমাণ', _loading ? '...' : '${pending.length}'),
        ('কমপ্লিট', _loading ? '...' : '${completed.length}'),
      ],
      bannerAction: addEntryButton('নতুন আবেদন', () => _openForm()),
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
              activeColor: const Color(0xFFD97706),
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
            title: 'কোনো আবেদন নেই',
            sub: _tab == 0
                ? 'এই মুহূর্তে কোনো অপেক্ষমাণ লোন আবেদন নেই'
                : 'কোনো কমপ্লিট হওয়া লোনের হিস্ট্রি নেই',
          )
        else
          for (final loan in active) ...[
            _LoanCard(
              loan: loan,
              canEdit: widget.data.canEdit(loan),
              canDelete: widget.data.canDelete(loan),
              onEdit: () => _openForm(loan),
              onDelete: () => _delete(loan),
              onComplete: () => _complete(loan),
            ),
            const SizedBox(height: 14),
          ],
      ],
    );
  }
}

class _LoanCard extends StatefulWidget {
  final DbRow loan;
  final bool canEdit;
  final bool canDelete;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final VoidCallback onComplete;
  const _LoanCard({
    required this.loan,
    required this.canEdit,
    required this.canDelete,
    required this.onEdit,
    required this.onDelete,
    required this.onComplete,
  });

  @override
  State<_LoanCard> createState() => _LoanCardState();
}

class _LoanCardState extends State<_LoanCard> {
  bool _expanded = false;

  Widget _detail(String label, dynamic value, [IconData? icon]) {
    final text = (value ?? '').toString();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFEEF2F7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 12, color: emerald),
                const SizedBox(width: 4),
              ],
              Text(
                label,
                style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8)),
              ),
            ],
          ),
          const SizedBox(height: 2),
          Text(
            text.isEmpty ? '--' : text,
            style: const TextStyle(
              fontSize: 13.5,
              fontWeight: FontWeight.w700,
              color: Color(0xFF334155),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final loan = widget.loan;
    final isPending = loan['status'] == 'pending';
    final isSavings = loan['application_type'] == 'savings';
    final name = (loan['member_name'] ?? '').toString();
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
                  colors: isSavings
                      ? [emerald, emerald.withValues(alpha: 0.4)]
                      : [navy2, gold.withValues(alpha: 0.55)],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  InkWell(
                    onTap: () => setState(() => _expanded = !_expanded),
                    borderRadius: BorderRadius.circular(12),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        initialAvatar(name.isEmpty ? '?' : name, memberNumber: loan['member_number']),
                        const SizedBox(width: 11),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Wrap(
                                spacing: 7,
                                runSpacing: 4,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  Text(
                                    name,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w700,
                                      color: ink,
                                    ),
                                  ),
                                  pillChip(
                                    isSavings ? 'সঞ্চয় উত্তোলন' : 'লোন',
                                    isSavings ? const Color(0xFF047857) : navy2,
                                  ),
                                ],
                              ),
                              const SizedBox(height: 2),
                              Text.rich(
                                TextSpan(
                                  children: [
                                    TextSpan(
                                      text:
                                          'সদস্য নং: #${loan['member_number'] ?? ''}  •  ',
                                    ),
                                    TextSpan(
                                      text:
                                          'ভিও - ${bengaliDigits((loan['vo_number'] ?? '').toString().padLeft(2, '0'))}',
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
                              formatDateBn(dhakaDateOfIso(loan['created_at'])),
                              isPending,
                            ),
                            const SizedBox(height: 4),
                            Icon(
                              _expanded
                                  ? Icons.keyboard_arrow_up
                                  : Icons.keyboard_arrow_down,
                              color: const Color(0xFF94A3B8),
                              size: 20,
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 13,
                      vertical: 11,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFEEF2F7)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'লোনের পরিমাণ',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  color: Color(0xFF94A3B8),
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text.rich(
                                TextSpan(
                                  children: [
                                    const TextSpan(
                                      text: '৳ ',
                                      style: TextStyle(color: emerald),
                                    ),
                                    TextSpan(
                                      text: formatBnNumber(
                                        numOf(loan['loan_amount']),
                                      ),
                                    ),
                                  ],
                                ),
                                style: const TextStyle(
                                  fontSize: 16.5,
                                  fontWeight: FontWeight.w800,
                                  color: ink,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              const Text(
                                'মোবাইল নম্বর',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  color: Color(0xFF94A3B8),
                                ),
                              ),
                              const SizedBox(height: 4),
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.phone_outlined,
                                    size: 14,
                                    color: emerald,
                                  ),
                                  const SizedBox(width: 4),
                                  Flexible(
                                    child: Text(
                                      (loan['phone_number'] ?? '')
                                              .toString()
                                              .isEmpty
                                          ? 'নেই'
                                          : '${loan['phone_number']}',
                                      style: const TextStyle(
                                        fontSize: 13.5,
                                        fontWeight: FontWeight.w700,
                                        color: Color(0xFF334155),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (_expanded) ...[
                    const SizedBox(height: 10),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: _detail(
                            'প্রদানের তারিখ',
                            loan['disbursement_date'] == null
                                ? null
                                : formatDateBn(loan['disbursement_date']),
                            Icons.calendar_today_outlined,
                          ),
                        ),
                        if (loan['application_type'] == 'loan') ...[
                          const SizedBox(width: 8),
                          Expanded(
                            child: _detail(
                              'লোনের উদ্দেশ্য',
                              loan['loan_purpose'],
                              Icons.info_outline,
                            ),
                          ),
                        ],
                      ],
                    ),
                    if ((loan['notes'] ?? '').toString().isNotEmpty) ...[
                      const SizedBox(height: 8),
                      _detail('অতিরিক্ত নোট', loan['notes']),
                    ],
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      if (isPending)
                        Expanded(
                          child: FilledButton.icon(
                            onPressed: widget.onComplete,
                            icon: const Icon(
                              Icons.check_circle_outline,
                              size: 17,
                            ),
                            label: const Text('কমপ্লিট করুন'),
                            style: FilledButton.styleFrom(
                              backgroundColor: emerald,
                              minimumSize: const Size(0, 46),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                          ),
                        ),
                      if (widget.canEdit) ...[
                        const SizedBox(width: 8),
                        IconButton.outlined(
                          onPressed: widget.onEdit,
                          icon: const Icon(Icons.edit_outlined, size: 18),
                          tooltip: 'এডিট',
                          style: IconButton.styleFrom(
                            foregroundColor: navy2,
                            side: const BorderSide(color: Color(0xFFDBE5F0)),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                            minimumSize: const Size(46, 46),
                          ),
                        ),
                      ],
                      if (widget.canDelete) ...[
                        const SizedBox(width: 8),
                        IconButton.outlined(
                          onPressed: widget.onDelete,
                          icon: const Icon(Icons.delete_outline, size: 18),
                          tooltip: 'মুছে ফেলুন',
                          style: IconButton.styleFrom(
                            foregroundColor: danger,
                            side: const BorderSide(color: Color(0xFFFECACA)),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                            minimumSize: const Size(46, 46),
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

// ── LoanFormModal port (২ ধাপ) ──────────────────────────────────────
class _LoanForm extends StatefulWidget {
  final AppData data;
  final DbRow? editData;
  const _LoanForm({required this.data, this.editData});

  @override
  State<_LoanForm> createState() => _LoanFormState();
}

class _LoanFormState extends State<_LoanForm> {
  int _step = 1;
  bool _saving = false;
  String _type = 'loan';
  String _voNumber = '';
  String _status = 'pending';
  String _disbursementDate = '';
  final _memberName = TextEditingController();
  final _memberNumber = TextEditingController();
  final _phone = TextEditingController();
  final _amount = TextEditingController();
  final _purpose = TextEditingController();
  final _notes = TextEditingController();

  bool get _isLoan => _type == 'loan';
  bool get _editing => widget.editData != null;

  @override
  void initState() {
    super.initState();
    final e = widget.editData;
    if (e != null) {
      _type = (e['application_type'] ?? 'loan').toString();
      _voNumber = (e['vo_number'] ?? '').toString();
      _status = (e['status'] ?? 'pending').toString();
      _disbursementDate = (e['disbursement_date'] ?? '').toString();
      _memberName.text = (e['member_name'] ?? '').toString();
      _memberNumber.text = (e['member_number'] ?? '').toString();
      _phone.text = (e['phone_number'] ?? '').toString();
      _amount.text = e['loan_amount']?.toString() ?? '';
      _purpose.text = (e['loan_purpose'] ?? '').toString();
      _notes.text = (e['notes'] ?? '').toString();
    }
  }

  @override
  void dispose() {
    for (final c in [
      _memberName,
      _memberNumber,
      _phone,
      _amount,
      _purpose,
      _notes,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  List<DbRow> get _voMembers => _voNumber.isEmpty
      ? []
      : widget.data.members
            .where((m) => m['vo_number'].toString() == _voNumber)
            .toList();

  void _selectMember(String memberId) {
    if (memberId.isEmpty) {
      setState(() {
        _memberName.clear();
        _memberNumber.clear();
        _phone.clear();
      });
      return;
    }
    for (final m in _voMembers) {
      if (m['id'].toString() == memberId) {
        setState(() {
          _memberName.text = (m['full_name'] ?? '').toString();
          _memberNumber.text = (m['member_number'] ?? '').toString();
          _phone.text = (m['phone_number'] ?? '').toString();
        });
      }
    }
  }

  Future<void> _submit() async {
    final form = {
      'application_type': _type,
      'member_name': _memberName.text,
      'vo_number': _voNumber,
      'member_number': _memberNumber.text,
      'phone_number': _phone.text,
      'loan_amount': _amount.text,
      'loan_purpose': _purpose.text,
      'disbursement_date': _disbursementDate,
      'notes': _notes.text,
      'status': _status,
    };
    final error = validateLoanForm(form);
    if (error != null) {
      showSnack(context, error, error: true);
      return;
    }
    setState(() => _saving = true);
    final payload = loanFormPayload(form);
    final r = _editing
        ? await LoanService.update(widget.editData!['id'], payload)
        : await LoanService.add(payload);
    if (!mounted) return;
    setState(() => _saving = false);
    if (reportResult(
      context,
      r,
      _editing ? 'আবেদন আপডেট করা হয়েছে' : 'নতুন আবেদন জমা হয়েছে',
    )) {
      Navigator.of(context).pop(true);
    }
  }

  Widget _typeToggle() {
    Widget btn(String type, String label, Color activeBg) {
      final active = _type == type;
      return Expanded(
        child: Material(
          color: active ? activeBg : Colors.transparent,
          borderRadius: BorderRadius.circular(11),
          child: InkWell(
            onTap: () => setState(() => _type = type),
            borderRadius: BorderRadius.circular(11),
            child: Container(
              constraints: const BoxConstraints(minHeight: 48),
              alignment: Alignment.center,
              child: Text(
                label,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: active ? Colors.white : const Color(0xFF64748B),
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFEEF2F7),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: borderColor),
      ),
      child: Row(
        children: [
          btn('loan', 'লোন আবেদন', navy2),
          const SizedBox(width: 6),
          btn('savings', 'সঞ্চয় উত্তোলন', emerald),
        ],
      ),
    );
  }

  Widget _stepIndicator() {
    final titles = ['ব্যক্তিগত', _isLoan ? 'লোন' : 'উত্তোলন'];
    final accent = _isLoan ? navy2 : emerald;
    return Row(
      children: [
        for (var i = 0; i < 2; i++) ...[
          if (i > 0)
            Expanded(
              child: Container(
                height: 2,
                margin: const EdgeInsets.only(bottom: 22),
                color: _step > i ? accent : const Color(0xFFE2E8F0),
              ),
            ),
          Column(
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _step >= i + 1 ? accent : const Color(0xFFEEF2F7),
                  border: _step >= i + 1
                      ? null
                      : Border.all(color: borderColor),
                ),
                alignment: Alignment.center,
                child: _step > i + 1
                    ? const Icon(Icons.check, size: 18, color: Colors.white)
                    : Text(
                        '${i + 1}',
                        style: TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: _step >= i + 1
                              ? Colors.white
                              : const Color(0xFF94A3B8),
                        ),
                      ),
              ),
              const SizedBox(height: 5),
              Text(
                titles[i],
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: _step >= i + 1 ? accent : const Color(0xFF94A3B8),
                ),
              ),
            ],
          ),
        ],
      ],
    );
  }

  List<Widget> _step1() {
    final activeVos = widget.data.voGroups
        .where((vo) => !boolOf(vo['is_disabled']))
        .toList();
    String selectedMemberId = '';
    for (final m in _voMembers) {
      if ((m['member_number'] ?? '').toString() == _memberNumber.text &&
          _memberNumber.text.isNotEmpty) {
        selectedMemberId = m['id'].toString();
      }
    }
    return [
      if (!_editing) ...[_typeToggle(), const SizedBox(height: 16)],
      _stepIndicator(),
      const SizedBox(height: 16),
      const FormSectionLabel(Icons.person_outline, 'ব্যক্তিগত তথ্য'),
      Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const FormFieldLabel('ভিও নম্বর', required: true),
                FormDropdown(
                  value: _voNumber,
                  hint: 'সিলেক্ট',
                  options: [
                    for (final vo in activeVos)
                      (vo['vo_number'].toString(), 'VO-${vo['vo_number']}'),
                  ],
                  onChanged: (v) => setState(() {
                    _voNumber = v;
                    _memberName.clear();
                    _memberNumber.clear();
                    _phone.clear();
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
                const FormFieldLabel('সদস্য নির্বাচন করুন'),
                FormDropdown(
                  value: selectedMemberId,
                  hint: _voNumber.isEmpty
                      ? 'প্রথমে ভিও নির্বাচন করুন'
                      : 'তালিকা থেকে সদস্য নির্বাচন করুন (ঐচ্ছিক)',
                  options: [
                    for (final m in _voMembers)
                      (
                        m['id'].toString(),
                        '${m['full_name']} (নং: ${m['member_number']})',
                      ),
                  ],
                  onChanged: _voNumber.isEmpty ? null : _selectMember,
                ),
              ],
            ),
          ),
        ],
      ),
      const SizedBox(height: 14),
      Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const FormFieldLabel('সদস্য নম্বর', required: true),
                TextField(
                  controller: _memberNumber,
                  decoration: fieldDecoration('সদস্য নং'),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const FormFieldLabel('মোবাইল নম্বর'),
                TextField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  decoration: fieldDecoration('০১XXXXXXXXX'),
                ),
              ],
            ),
          ),
        ],
      ),
      const SizedBox(height: 14),
      const FormFieldLabel('সদস্যের নাম', required: true),
      TextField(
        controller: _memberName,
        decoration: fieldDecoration('সদস্যের নাম লিখুন'),
      ),
    ];
  }

  List<Widget> _step2() {
    return [
      _stepIndicator(),
      const SizedBox(height: 16),
      FormSectionLabel(
        Icons.attach_money,
        _isLoan ? 'লোনের বিবরণ' : 'উত্তোলনের বিবরণ',
      ),
      FormFieldLabel(
        _isLoan ? 'লোনের পরিমাণ (৳)' : 'উত্তোলনের পরিমাণ (৳)',
        required: true,
      ),
      TextField(
        controller: _amount,
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.]'))],
        decoration: fieldDecoration(''),
      ),
      const SizedBox(height: 14),
      const FormFieldLabel('প্রদানের তারিখ'),
      DateField(
        value: _disbursementDate,
        onChanged: (v) => setState(() => _disbursementDate = v),
      ),
      if (_isLoan) ...[
        const SizedBox(height: 14),
        const FormFieldLabel('লোনের উদ্দেশ্য'),
        TextField(
          controller: _purpose,
          decoration: fieldDecoration('যেমন: ব্যবসা, কৃষি ইত্যাদি'),
        ),
      ],
      const SizedBox(height: 14),
      const FormFieldLabel('অতিরিক্ত নোট'),
      TextField(
        controller: _notes,
        maxLines: 3,
        decoration: fieldDecoration('নোট লিখুন...'),
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final stepTitle = _step == 1 ? 'ব্যক্তিগত' : (_isLoan ? 'লোন' : 'উত্তোলন');
    return FormSheet(
      title: _editing ? 'আবেদন সংশোধন' : 'নতুন আবেদন',
      subtitle: 'ধাপ $_step / ২ — $stepTitle তথ্য',
      icon: Icons.attach_money,
      saving: _saving,
      savingLabel: 'সেভ হচ্ছে...',
      cancelLabel: _step > 1 ? 'পিছনে' : 'বাতিল',
      submitLabel: _step < 2
          ? 'পরবর্তী ধাপ'
          : (_editing ? 'আপডেট করুন' : 'আবেদন জমা দিন'),
      onCancel: () {
        if (_step > 1) {
          setState(() => _step = 1);
        } else {
          Navigator.of(context).pop(false);
        }
      },
      onSubmit: _step < 2 ? () => setState(() => _step = 2) : _submit,
      children: [
        ...(_step == 1 ? _step1() : _step2()),
        const SizedBox(height: 8),
      ],
    );
  }
}
