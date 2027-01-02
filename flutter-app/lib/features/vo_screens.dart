// VOListPage.jsx + VODetailPage.jsx port: VO add/edit/delete,
// disable toggle, next_kisti_date bulk, member stats ও সদস্য action।
import 'package:flutter/material.dart';

import '../logic.dart';
import 'foundation.dart';
import 'member_card.dart';

const _weekOptions = ['১ম', '২য়', '৩য়', '৪র্থ', '৫ম'];
const _dayOptions = [
  'শনিবার',
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
];
const _bnWeekdaysSunFirst = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

/// VOListPage formatDateBangla: তারিখ + বার
String? nextKistiLabel(dynamic dateStr) {
  if (dateStr == null) return null;
  final d = DateTime.tryParse(dateStr.toString());
  if (d == null) return null;
  final day = _bnWeekdaysSunFirst[d.weekday % 7];
  return 'পরবর্তী কিস্তি: ${bengaliDigits(d.day.toString().padLeft(2, '0'))}/${bengaliDigits(d.month.toString().padLeft(2, '0'))}/${bengaliDigits(d.year)} ($day)';
}

Future<void> openVoDetail(
  BuildContext context, {
  required AppData data,
  required int voNumber,
  required RefreshData onRefresh,
  void Function(AppData)? onData,
}) async {
  await Navigator.of(context).push(
    MaterialPageRoute(
      builder: (_) => VoDetailScreen(
        data: data,
        voNumber: voNumber,
        onRefresh: onRefresh,
        onData: onData,
      ),
    ),
  );
}

// ── VO তালিকা ───────────────────────────────────────────────────────
class VoListScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const VoListScreen({super.key, required this.data, required this.onRefresh});

  @override
  State<VoListScreen> createState() => _VoListScreenState();
}

class _VoListScreenState extends State<VoListScreen> {
  late AppData _data = widget.data;
  String _search = '';

  Future<void> _refresh() async {
    final fresh = await widget.onRefresh();
    if (fresh != null && mounted) setState(() => _data = fresh);
  }

  Future<void> _addVo() async {
    final done = await showVoForm(context);
    if (done) await _refresh();
  }

  Future<void> _editVo(DbRow vo) async {
    final done = await showVoForm(context, editData: vo);
    if (done) await _refresh();
  }

  Future<void> _deleteVo(DbRow vo) async {
    final ok = await confirmDialog(
      context,
      title: 'ভিও মুছে ফেলুন',
      message: 'এই ভিও মুছে ফেলতে চান?',
      confirmLabel: 'হ্যাঁ, মুছে ফেলুন',
      dangerAction: true,
    );
    if (!ok) return;
    final result = await VoService.delete(vo['id']);
    if (!mounted) return;
    if (result.ok) {
      showSnack(context, 'ভিও সফলভাবে মুছে ফেলা হয়েছে');
      await _refresh();
    } else {
      showSnack(context, result.errorMessage!, error: true);
    }
  }

  Future<void> _toggleDisabled(DbRow vo) async {
    final next = !boolOf(vo['is_disabled']);
    final result = await VoService.toggleDisabled(vo['id'], next);
    if (!mounted) return;
    if (result.ok) {
      showSnack(
        context,
        next ? 'ভিও ডিসেবল করা হয়েছে' : 'ভিও এনাবল করা হয়েছে',
      );
      await _refresh();
    } else {
      showSnack(context, result.errorMessage!, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final counts = <int, int>{};
    for (final m in _data.members) {
      final n = numOf(m['vo_number']).toInt();
      counts[n] = (counts[n] ?? 0) + 1;
    }
    final totalMembers = counts.values.fold<int>(0, (s, n) => s + n);
    final q = _search.toLowerCase();
    final filtered = _data.voGroups.where((vo) {
      if (_search.isEmpty) return true;
      return numOf(vo['vo_number']).toInt().toString().contains(_search) ||
          (vo['vo_name']?.toString().toLowerCase().contains(q) ?? false);
    }).toList();

    return ReportScaffold(
      title: 'ভিও তালিকা',
      onRefreshTap: _refresh,
      body: RefreshIndicator(
        color: emerald,
        onRefresh: _refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            PageBanner(
              title: 'ভিও তালিকা',
              sub: 'Village Organization গ্রুপসমূহ',
              chips: [
                ('মোট ভিও', bengaliDigits(_data.voGroups.length)),
                ('মোট সদস্য', bengaliDigits(totalMembers)),
              ],
              action: FilledButton.icon(
                onPressed: _addVo,
                icon: const Icon(Icons.add, size: 19),
                label: const Text('নতুন ভিও'),
                style: FilledButton.styleFrom(
                  backgroundColor: emerald,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(13),
                  ),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 12,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 14),
            SearchField(
              hint: 'ভিও নম্বর বা নাম খুঁজুন...',
              onChanged: (v) => setState(() => _search = v),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                const Text(
                  'সকল ভিও গ্রুপ',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: ink,
                  ),
                ),
                const SizedBox(width: 8),
                pillChip('${bengaliDigits(filtered.length)}টি', emerald),
              ],
            ),
            const SizedBox(height: 11),
            if (filtered.isEmpty)
              EmptyState(
                icon: Icons.groups_outlined,
                title: 'কোনো ভিও পাওয়া যায়নি',
                sub: 'নতুন ভিও গ্রুপ যোগ করুন',
                action: FilledButton.icon(
                  onPressed: _addVo,
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('প্রথম ভিও যোগ করুন'),
                  style: FilledButton.styleFrom(backgroundColor: emerald),
                ),
              ),
            for (final vo in filtered)
              Padding(
                padding: const EdgeInsets.only(bottom: 11),
                child: _VoCard(
                  vo: vo,
                  memberCount: counts[numOf(vo['vo_number']).toInt()] ?? 0,
                  allowEdit: _data.canEdit(vo),
                  allowDelete: _data.canDelete(vo),
                  onTap: () => openVoDetail(
                    context,
                    data: _data,
                    voNumber: numOf(vo['vo_number']).toInt(),
                    onRefresh: widget.onRefresh,
                    onData: (d) {
                      if (mounted) setState(() => _data = d);
                    },
                  ),
                  onEdit: () => _editVo(vo),
                  onDelete: () => _deleteVo(vo),
                  onToggleDisable: () => _toggleDisabled(vo),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _VoCard extends StatelessWidget {
  final DbRow vo;
  final int memberCount;
  final bool allowEdit;
  final bool allowDelete;
  final VoidCallback onTap;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final VoidCallback onToggleDisable;
  const _VoCard({
    required this.vo,
    required this.memberCount,
    required this.allowEdit,
    required this.allowDelete,
    required this.onTap,
    required this.onEdit,
    required this.onDelete,
    required this.onToggleDisable,
  });

  @override
  Widget build(BuildContext context) {
    final disabled = boolOf(vo['is_disabled']);
    final voNum = numOf(vo['vo_number']).toInt();
    final kisti = nextKistiLabel(vo['next_kisti_date']);
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          decoration: BoxDecoration(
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
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                height: 3,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: disabled
                        ? const [Color(0xFF94A3B8), Color(0xFFCBD5E1)]
                        : const [navy2, emerald, gold],
                  ),
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(16),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 8, 14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 52,
                          height: 52,
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: disabled
                                  ? const [Color(0xFF64748B), Color(0xFF475569)]
                                  : const [navy, navy2, Color(0xFF0A3D3A)],
                            ),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Text(
                                'ভিও',
                                style: TextStyle(
                                  color: gold,
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w700,
                                  height: 1.2,
                                ),
                              ),
                              Text(
                                bengaliDigits(voNum.toString().padLeft(2, '0')),
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 19,
                                  fontWeight: FontWeight.w800,
                                  height: 1.15,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Wrap(
                                spacing: 7,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  Text(
                                    'ভিও - ${bengaliDigits(voNum.toString().padLeft(2, '0'))}',
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w800,
                                      color: ink,
                                    ),
                                  ),
                                  if (disabled)
                                    pillChip('ডিসেবল', const Color(0xFF64748B)),
                                ],
                              ),
                              if (vo['vo_name']?.toString().isNotEmpty ?? false)
                                Padding(
                                  padding: const EdgeInsets.only(top: 2),
                                  child: Text(
                                    vo['vo_name'].toString(),
                                    style: const TextStyle(
                                      fontSize: 12.5,
                                      color: muted,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                        PopupMenuButton<String>(
                          icon: const Icon(
                            Icons.more_vert,
                            color: muted,
                            size: 20,
                          ),
                          tooltip: 'ভিও অপশন',
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(13),
                          ),
                          onSelected: (v) {
                            if (v == 'toggle') onToggleDisable();
                            if (v == 'edit') onEdit();
                            if (v == 'delete') onDelete();
                          },
                          itemBuilder: (_) => [
                            PopupMenuItem(
                              value: 'toggle',
                              child: Row(
                                children: [
                                  Icon(
                                    disabled
                                        ? Icons.toggle_on_outlined
                                        : Icons.toggle_off_outlined,
                                    size: 19,
                                    color: disabled
                                        ? emerald
                                        : const Color(0xFFB45309),
                                  ),
                                  const SizedBox(width: 8),
                                  Text(disabled ? 'এনাবল করুন' : 'ডিসেবল করুন'),
                                ],
                              ),
                            ),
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
                                      color: danger,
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
                    Wrap(
                      spacing: 7,
                      runSpacing: 7,
                      children: [
                        if (vo['collection_day']?.toString().isNotEmpty ??
                            false)
                          pillChip(
                            vo['collection_day'].toString(),
                            const Color(0xFF8A6D2F),
                            icon: Icons.calendar_today_outlined,
                          ),
                        if (kisti != null)
                          pillChip(
                            kisti,
                            const Color(0xFF047857),
                            icon: Icons.calendar_today_outlined,
                          )
                        else
                          pillChip(
                            'তারিখ সেট নেই',
                            const Color(0xFF94A3B8),
                            icon: Icons.calendar_today_outlined,
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        const Icon(
                          Icons.people_outline,
                          size: 17,
                          color: emerald,
                        ),
                        const SizedBox(width: 6),
                        const Text(
                          'সদস্য সংখ্যা',
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                            color: muted,
                          ),
                        ),
                        const Spacer(),
                        Text(
                          bengaliDigits(memberCount),
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            color: navy2,
                          ),
                        ),
                        const Text(
                          ' জন',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: muted,
                          ),
                        ),
                        const SizedBox(width: 12),
                        const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              'বিস্তারিত',
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: emerald,
                              ),
                            ),
                            Icon(Icons.arrow_forward, size: 15, color: emerald),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// VO add/edit sheet (VOListPage modal হুবহু)
Future<bool> showVoForm(BuildContext context, {DbRow? editData}) async {
  final result = await showFormSheet<bool>(
    context,
    (_) => _VoFormSheet(editData: editData),
  );
  return result ?? false;
}

class _VoFormSheet extends StatefulWidget {
  final DbRow? editData;
  const _VoFormSheet({this.editData});
  @override
  State<_VoFormSheet> createState() => _VoFormSheetState();
}

class _VoFormSheetState extends State<_VoFormSheet> {
  late final TextEditingController _number;
  late final TextEditingController _name;
  String _week = '১ম';
  String _day = 'রবিবার';
  bool _saving = false;

  bool get _isEdit => widget.editData != null;

  @override
  void initState() {
    super.initState();
    final e = widget.editData;
    _number = TextEditingController(
      text: e == null ? '' : numOf(e['vo_number']).toInt().toString(),
    );
    _name = TextEditingController(text: e?['vo_name']?.toString() ?? '');
    final parts = (e?['collection_day']?.toString() ?? '১ম রবিবার').split(' ');
    if (parts.isNotEmpty && _weekOptions.contains(parts[0])) {
      _week = parts[0];
    }
    if (parts.length > 1 && _dayOptions.contains(parts[1])) _day = parts[1];
  }

  @override
  void dispose() {
    _number.dispose();
    _name.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final voNumber = int.tryParse(_number.text.trim());
    if (voNumber == null) {
      showSnack(context, 'ভিও নম্বর প্রবেশ করুন', error: true);
      return;
    }
    setState(() => _saving = true);
    final payload = {
      'vo_number': voNumber,
      'vo_name': _name.text.isEmpty ? null : _name.text,
      'collection_day': '$_week $_day',
    };
    final result = _isEdit
        ? await VoService.update(widget.editData!['id'], payload)
        : await VoService.add(payload);
    if (!mounted) return;
    setState(() => _saving = false);
    if (result.ok) {
      showSnack(
        context,
        _isEdit
            ? 'ভিও সফলভাবে আপডেট করা হয়েছে'
            : 'নতুন ভিও সফলভাবে যোগ করা হয়েছে',
      );
      Navigator.of(context).pop(true);
    } else {
      showSnack(context, result.errorMessage!, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return FormSheet(
      title: _isEdit ? 'ভিও সম্পাদনা করুন' : 'নতুন ভিও যোগ করুন',
      subtitle: 'Village Organization গ্রুপ',
      icon: _isEdit ? Icons.edit_outlined : Icons.groups_outlined,
      onCancel: () => Navigator.of(context).pop(false),
      onSubmit: _submit,
      submitLabel: _isEdit ? 'আপডেট করুন' : 'ভিও যোগ করুন',
      savingLabel: _isEdit ? 'সেভ হচ্ছে...' : 'যোগ হচ্ছে...',
      saving: _saving,
      children: [
        const FormFieldLabel('ভিও নম্বর', required: true),
        TextField(
          controller: _number,
          keyboardType: TextInputType.number,
          autofocus: true,
          decoration: fieldDecoration('যেমন: ১, ২, ৩...'),
        ),
        const SizedBox(height: 14),
        const FormFieldLabel('ভিও নাম (ঐচ্ছিক)'),
        TextField(
          controller: _name,
          decoration: fieldDecoration('বিবরণমূলক নাম'),
        ),
        const SizedBox(height: 14),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const FormFieldLabel('সপ্তাহ'),
                  DropdownButtonFormField<String>(
                    initialValue: _week,
                    isExpanded: true,
                    decoration: fieldDecoration(''),
                    items: [
                      for (final w in _weekOptions)
                        DropdownMenuItem(value: w, child: Text(w)),
                    ],
                    onChanged: (v) => setState(() => _week = v ?? _week),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 11),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const FormFieldLabel('বার'),
                  DropdownButtonFormField<String>(
                    initialValue: _day,
                    isExpanded: true,
                    decoration: fieldDecoration(''),
                    items: [
                      for (final d in _dayOptions)
                        DropdownMenuItem(value: d, child: Text(d)),
                    ],
                    onChanged: (v) => setState(() => _day = v ?? _day),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}

// ── VO বিস্তারিত ─────────────────────────────────────────────────────
class VoDetailScreen extends StatefulWidget {
  final AppData data;
  final int voNumber;
  final RefreshData onRefresh;
  final void Function(AppData)? onData;
  const VoDetailScreen({
    super.key,
    required this.data,
    required this.voNumber,
    required this.onRefresh,
    this.onData,
  });

  @override
  State<VoDetailScreen> createState() => _VoDetailScreenState();
}

class _VoDetailScreenState extends State<VoDetailScreen> {
  late AppData _data = widget.data;
  String _query = '';
  String _filterDue = '';
  String _filterCalled = '';
  bool _showFilters = false;
  String _bulkDate = '';
  bool _bulkSaving = false;
  bool _autoOverdueChecked = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _autoOverdue());
  }

  Future<void> _autoOverdue() async {
    if (_autoOverdueChecked) return;
    _autoOverdueChecked = true;
    final changed = await MemberService.markAutoOverdue(_voMembers);
    if (changed) await _refresh();
  }

  List<DbRow> get _voMembers => _data.members
      .where((m) => numOf(m['vo_number']).toInt() == widget.voNumber)
      .toList();

  Future<void> _refresh() async {
    final fresh = await widget.onRefresh();
    if (fresh != null) {
      widget.onData?.call(fresh);
      if (mounted) setState(() => _data = fresh);
    }
  }

  MemberOps get _ops => MemberOps(
    context: context,
    data: _data,
    onRefresh: widget.onRefresh,
    onData: (d) {
      widget.onData?.call(d);
      if (mounted) setState(() => _data = d);
    },
  );

  Future<void> _saveBulk() async {
    if (_bulkDate.isEmpty) {
      showSnack(context, 'দয়া করে তারিখ নির্বাচন করুন', error: true);
      return;
    }
    setState(() => _bulkSaving = true);
    final voInfo = _data.voByNumber(widget.voNumber);
    final result = await MemberService.setNextMonthDateForPaidMembers(
      voMembers: _voMembers,
      voNumber: widget.voNumber,
      dateStr: _bulkDate,
      voId: voInfo?['id'],
    );
    if (!mounted) return;
    setState(() => _bulkSaving = false);
    if (result.ok) {
      showSnack(context, 'আগামী মাসের কিস্তির তারিখ সফলভাবে সেট করা হয়েছে');
      await _refresh();
    } else {
      showSnack(context, result.errorMessage!, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final voNum = widget.voNumber;
    final voInfo = _data.voByNumber(voNum);
    final stats = voStatsOf(_data.members, voNum);
    final today = todayDhaka();
    final todayMembers = _voMembers
        .where((m) => m['loan_payment_date'] == today)
        .toList();
    final filtered = filterMembers(
      _voMembers,
      query: _query,
      filterDue: _filterDue,
      filterCalled: _filterCalled,
    )..sort(compareMemberNumber);

    return ReportScaffold(
      title: 'ভিও নং- ${bengaliDigits(voNum.toString().padLeft(2, '0'))}',
      onRefreshTap: _refresh,
      body: RefreshIndicator(
        color: emerald,
        onRefresh: _refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            PageBanner(
              title:
                  'ভিও নং- ${bengaliDigits(voNum.toString().padLeft(2, '0'))}',
              sub: 'ভিও বিস্তারিত তথ্য',
              chips: [
                if (voInfo?['collection_day']?.toString().isNotEmpty ?? false)
                  ('কালেকশন', voInfo!['collection_day'].toString()),
                ('মোট সদস্য', bengaliDigits(stats.totalMembers)),
                ('আজ পরিশোধ', bengaliDigits(stats.todayPayments)),
                ('বকেয়া', bengaliDigits(stats.dueMembers)),
              ],
            ),
            const SizedBox(height: 14),
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 11,
              crossAxisSpacing: 11,
              childAspectRatio: 2.15,
              children: [
                _statPill(
                  'মোট সদস্য',
                  stats.totalMembers,
                  Icons.people_outline,
                  navy2,
                ),
                _statPill(
                  'কল করা হয়েছে',
                  stats.calledMembers,
                  Icons.phone_outlined,
                  emerald,
                ),
                _statPill(
                  'আজ পরিশোধ',
                  stats.todayPayments,
                  Icons.today_outlined,
                  const Color(0xFFD97706),
                ),
                _statPill(
                  'বকেয়া',
                  stats.dueMembers,
                  Icons.warning_amber_outlined,
                  danger,
                ),
              ],
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: borderColor),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      const Icon(
                        Icons.calendar_today_outlined,
                        color: emerald,
                        size: 20,
                      ),
                      const SizedBox(width: 9),
                      const Text(
                        'আগামী মাসের কিস্তি:',
                        style: TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                          color: ink,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 11),
                  Row(
                    children: [
                      Expanded(
                        child: DateField(
                          value: _bulkDate,
                          hint: 'আগামী মাসের কিস্তির তারিখ',
                          onChanged: (v) => setState(() => _bulkDate = v),
                        ),
                      ),
                      const SizedBox(width: 9),
                      SizedBox(
                        height: 50,
                        child: FilledButton(
                          onPressed: _bulkSaving ? null : _saveBulk,
                          style: FilledButton.styleFrom(
                            backgroundColor: emerald,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(13),
                            ),
                            padding: const EdgeInsets.symmetric(horizontal: 22),
                          ),
                          child: _bulkSaving
                              ? const SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    color: Colors.white,
                                    strokeWidth: 2.4,
                                  ),
                                )
                              : const Text(
                                  'সেভ',
                                  style: TextStyle(
                                    fontSize: 14.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            if (todayMembers.isNotEmpty) ...[
              const SizedBox(height: 18),
              Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [navy2, Color(0xFF123A6E)],
                      ),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(
                      Icons.calendar_today_outlined,
                      color: Colors.white,
                      size: 18,
                    ),
                  ),
                  const SizedBox(width: 10),
                  const Text(
                    'আজ ঋণ পরিশোধের তালিকা',
                    style: TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w800,
                      color: ink,
                    ),
                  ),
                  const SizedBox(width: 8),
                  pillChip(
                    '${bengaliDigits(todayMembers.length)} জন',
                    const Color(0xFFB45309),
                  ),
                ],
              ),
              const SizedBox(height: 11),
              for (final m in todayMembers)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: MemberCard(member: m, data: _data, ops: _ops),
                ),
            ],
            const SizedBox(height: 18),
            Row(
              children: [
                Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [navy2, Color(0xFF123A6E)],
                    ),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.people_outline,
                    color: emeraldLight,
                    size: 19,
                  ),
                ),
                const SizedBox(width: 10),
                const Expanded(
                  child: Text(
                    'এই ভিও-র সকল সদস্য',
                    style: TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w800,
                      color: ink,
                    ),
                  ),
                ),
                pillChip('${bengaliDigits(filtered.length)} জন', emerald),
                const SizedBox(width: 8),
                FilledButton.icon(
                  onPressed: () => _ops.add(defaultVoNumber: voNum),
                  icon: const Icon(Icons.person_add_outlined, size: 17),
                  label: const Text('নতুন সদস্য'),
                  style: FilledButton.styleFrom(
                    backgroundColor: emerald,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: borderColor),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: SearchField(
                          hint: 'নাম বা মোবাইল...',
                          onChanged: (v) => setState(() => _query = v),
                        ),
                      ),
                      const SizedBox(width: 9),
                      OutlinedButton.icon(
                        onPressed: () =>
                            setState(() => _showFilters = !_showFilters),
                        icon: const Icon(Icons.filter_list, size: 18),
                        label: const Text('ফিল্টার'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: muted,
                          side: const BorderSide(color: borderColor),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(13),
                          ),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 13,
                            vertical: 14,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (_showFilters) ...[
                    const SizedBox(height: 11),
                    Row(
                      children: [
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            initialValue: _filterDue,
                            isExpanded: true,
                            decoration: fieldDecoration(''),
                            style: const TextStyle(fontSize: 13, color: ink),
                            items: const [
                              DropdownMenuItem(
                                value: '',
                                child: Text('সকল বকেয়া'),
                              ),
                              DropdownMenuItem(
                                value: 'due',
                                child: Text('বকেয়া আছে'),
                              ),
                              DropdownMenuItem(
                                value: 'clear',
                                child: Text('বকেয়া নেই'),
                              ),
                              DropdownMenuItem(
                                value: 'paid_today',
                                child: Text('আজকের পরিশোধ'),
                              ),
                            ],
                            onChanged: (v) =>
                                setState(() => _filterDue = v ?? ''),
                          ),
                        ),
                        const SizedBox(width: 9),
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            initialValue: _filterCalled,
                            isExpanded: true,
                            decoration: fieldDecoration(''),
                            style: const TextStyle(fontSize: 13, color: ink),
                            items: const [
                              DropdownMenuItem(
                                value: '',
                                child: Text('কল অবস্থা'),
                              ),
                              DropdownMenuItem(
                                value: 'called',
                                child: Text('কল হয়েছে'),
                              ),
                              DropdownMenuItem(
                                value: 'not-called',
                                child: Text('কল হয়নি'),
                              ),
                            ],
                            onChanged: (v) =>
                                setState(() => _filterCalled = v ?? ''),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 13),
            if (filtered.isEmpty)
              EmptyState(
                icon: Icons.people_outline,
                title: 'কোনো সদস্য পাওয়া যায়নি',
                action: FilledButton.icon(
                  onPressed: () => _ops.add(defaultVoNumber: voNum),
                  icon: const Icon(Icons.person_add_outlined, size: 18),
                  label: const Text('নতুন সদস্য যোগ করুন'),
                  style: FilledButton.styleFrom(backgroundColor: emerald),
                ),
              ),
            for (final m in filtered)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: MemberCard(member: m, data: _data, ops: _ops),
              ),
          ],
        ),
      ),
    );
  }

  Widget _statPill(String title, int value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(15),
        border: Border.all(color: borderColor),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.09),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  bengaliDigits(value),
                  style: const TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w800,
                    color: ink,
                    height: 1.1,
                  ),
                ),
                Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 11.5, color: muted),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
