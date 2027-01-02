// BookCollectionPage.jsx port: আমার কাছে/ফেরত tabs, রানিং/বাতিল/সব
// status filter, VO filter chips, VO group, membership_status select,
// note blur-এ সেভ, ফেরত/ফিরিয়ে আনো, বই যোগ form। Web-এ delete ও
// ownership gating নেই — এখানেও নেই।
import 'package:flutter/material.dart';

import '../logic.dart';
import 'foundation.dart';
import 'phase_b_common.dart';

class BooksScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const BooksScreen({super.key, required this.data, required this.onRefresh});

  @override
  State<BooksScreen> createState() => _BooksScreenState();
}

class _BooksScreenState extends State<BooksScreen> {
  List<DbRow> _books = [];
  bool _loading = true;
  String? _error;
  String _selectedVo = 'all';
  String _activeTab = 'with-me';
  String _selectedStatus = 'running';

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    final r = await BookService.fetch();
    if (!mounted) return;
    setState(() {
      _books = r.rows;
      _error = r.error;
      _loading = false;
    });
  }

  Future<void> _reloadAll() async {
    await _fetch();
    await widget.onRefresh();
  }

  String _voName(int num) {
    final vo = widget.data.voByNumber(num);
    final name = (vo?['vo_name'] ?? '').toString();
    return name.isNotEmpty ? name : 'ভিও $num';
  }

  Future<void> _returnBook(DbRow book) async {
    final r = await BookService.setReturnStatus(book['id'], 'returned');
    if (!mounted) return;
    if (reportResult(context, r, 'বই ফেরত দেওয়া হয়েছে!')) {
      await _reloadAll();
    }
  }

  Future<void> _unreturnBook(DbRow book) async {
    final r = await BookService.setReturnStatus(book['id'], 'with-me');
    if (!mounted) return;
    if (reportResult(
      context,
      r,
      'আমার কাছে আছে তালিকায় ফিরিয়ে আনা হয়েছে!',
    )) {
      await _reloadAll();
    }
  }

  Future<void> _statusChange(DbRow book, String status) async {
    final r = await BookService.setMembershipStatus(book['id'], status);
    if (!mounted) return;
    if (reportResult(context, r, 'সদস্যপদ আপডেট হয়েছে')) {
      await _reloadAll();
    }
  }

  Future<void> _updateNote(DbRow book, String note) async {
    final r = await BookService.updateNote(book['id'], note);
    if (!mounted) return;
    if (reportResult(context, r, 'নোট সেভ হয়েছে')) {
      setState(() {
        _books = _books
            .map((b) => b['id'] == book['id'] ? {...b, 'note': note} : b)
            .toList();
      });
    }
  }

  Future<void> _add() async {
    final saved = await showFormSheet<bool>(
      context,
      (_) => _BookForm(data: widget.data),
    );
    if (saved == true) await _reloadAll();
  }

  Widget _statCard(String label, int count, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(16),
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
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: color.withValues(alpha: 0.18)),
                ),
                child: Icon(icon, color: color, size: 21),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  label,
                  style: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: muted,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            _loading ? '...' : '$count',
            textAlign: TextAlign.right,
            style: TextStyle(
              fontSize: 32,
              fontWeight: FontWeight.w800,
              color: color,
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }

  Widget _voChip(String label, bool active, VoidCallback onTap) {
    return Material(
      color: active ? navy2 : Colors.white,
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: active ? navy2 : const Color(0xFFDBE5F0)),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: active ? Colors.white : const Color(0xFF475569),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final base = booksByMembership(_books, _selectedStatus);
    final withMe = base.where((b) => b['return_status'] == 'with-me').length;
    final returned = base.where((b) => b['return_status'] == 'returned').length;
    final filtered = filterBooks(
      _books,
      membershipStatus: _selectedStatus,
      selectedVo: _selectedVo,
      activeTab: _activeTab,
    );
    final grouped = groupBooksByVo(filtered);

    return PhaseBPage(
      title: 'বই সংগ্রহ',
      bannerTitle: 'বই সংগ্রহ',
      bannerSub:
          'মোট ${_books.length} টি বই • $withMe আমার কাছে • $returned ফেরত',
      chips: [
        ('আমার কাছে', _loading ? '...' : '$withMe'),
        ('ফেরত', _loading ? '...' : '$returned'),
      ],
      bannerAction: addEntryButton('বই যোগ', _add),
      loading: _loading,
      error: _error,
      onRetry: _fetch,
      onPullRefresh: _reloadAll,
      children: [
        Row(
          children: [
            Expanded(
              child: _statCard(
                'আমার কাছে আছে',
                withMe,
                Icons.local_library_outlined,
                navy2,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _statCard(
                'ফেরত দিয়েছি',
                returned,
                Icons.inventory_2_outlined,
                emerald,
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        SegmentTabs(
          index: _activeTab == 'with-me' ? 0 : 1,
          onChanged: (i) =>
              setState(() => _activeTab = i == 0 ? 'with-me' : 'returned'),
          tabs: [
            (
              icon: Icons.local_library_outlined,
              label: 'আমার কাছে আছে ($withMe)',
              activeColor: navy2,
            ),
            (
              icon: Icons.check_circle_outline,
              label: 'ফেরত দিয়েছি ($returned)',
              activeColor: emerald,
            ),
          ],
        ),
        const SizedBox(height: 10),
        SegmentTabs(
          index: switch (_selectedStatus) {
            'running' => 0,
            'cancelled' => 1,
            _ => 2,
          },
          onChanged: (i) => setState(
            () => _selectedStatus = ['running', 'cancelled', 'all'][i],
          ),
          tabs: const [
            (
              icon: Icons.check_circle_outline,
              label: 'রানিং',
              activeColor: emerald,
            ),
            (icon: Icons.cancel_outlined, label: 'বাতিল', activeColor: danger),
            (icon: Icons.list_alt_outlined, label: 'সব', activeColor: navy2),
          ],
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 7,
          runSpacing: 7,
          children: [
            _voChip(
              'সব ভিও',
              _selectedVo == 'all',
              () => setState(() => _selectedVo = 'all'),
            ),
            for (final voNum in bookVoNumbers(_books))
              _voChip(
                _voName(voNum),
                _selectedVo == '$voNum',
                () => setState(() => _selectedVo = '$voNum'),
              ),
          ],
        ),
        const SizedBox(height: 16),
        if (filtered.isEmpty)
          EmptyState(
            icon: Icons.menu_book_outlined,
            title: _activeTab == 'with-me'
                ? 'কোনো বই এখন আমার কাছে নেই'
                : 'কোনো ফেরত দেওয়া বই নেই',
            action: _activeTab == 'with-me'
                ? FilledButton.icon(
                    onPressed: _add,
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('বই যোগ করুন'),
                    style: FilledButton.styleFrom(backgroundColor: emerald),
                  )
                : null,
          )
        else
          for (final (voNum, vBooks) in grouped) ...[
            _voSection(voNum, vBooks),
            const SizedBox(height: 16),
          ],
      ],
    );
  }

  Widget _voSection(int voNum, List<DbRow> vBooks) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: borderColor),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0D0A1628),
            blurRadius: 12,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: const BoxDecoration(
              color: Color(0xFFF8FAFC),
              borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
              border: Border(bottom: BorderSide(color: Color(0xFFEEF2F7))),
            ),
            child: Row(
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF0D1F3C), Color(0xFF123A6E)],
                    ),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.groups_outlined,
                    color: emeraldLight,
                    size: 19,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    _voName(voNum),
                    style: const TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w800,
                      color: ink,
                    ),
                  ),
                ),
                pillChip('${vBooks.length} টি', const Color(0xFF047857)),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 4),
            child: Column(
              children: [
                for (final book in vBooks) ...[
                  _BookRow(
                    key: ValueKey(book['id']),
                    book: book,
                    withMe: _activeTab == 'with-me',
                    onReturn: () => _returnBook(book),
                    onUnreturn: () => _unreturnBook(book),
                    onStatus: (s) => _statusChange(book, s),
                    onNote: (n) => _updateNote(book, n),
                  ),
                  const SizedBox(height: 10),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _BookRow extends StatefulWidget {
  final DbRow book;
  final bool withMe;
  final VoidCallback onReturn;
  final VoidCallback onUnreturn;
  final ValueChanged<String> onStatus;
  final ValueChanged<String> onNote;
  const _BookRow({
    super.key,
    required this.book,
    required this.withMe,
    required this.onReturn,
    required this.onUnreturn,
    required this.onStatus,
    required this.onNote,
  });

  @override
  State<_BookRow> createState() => _BookRowState();
}

class _BookRowState extends State<_BookRow> {
  late final TextEditingController _note;
  late final FocusNode _noteFocus;

  @override
  void initState() {
    super.initState();
    _note = TextEditingController(text: (widget.book['note'] ?? '').toString());
    _noteFocus = FocusNode()
      ..addListener(() {
        // web onBlur: বদলালেই সেভ
        if (!_noteFocus.hasFocus &&
            _note.text != (widget.book['note'] ?? '').toString()) {
          widget.onNote(_note.text);
        }
      });
  }

  @override
  void dispose() {
    _note.dispose();
    _noteFocus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final book = widget.book;
    final status = (book['membership_status'] ?? 'running').toString();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFEEF2F7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: widget.withMe
                      ? const Color(0xFFEEF2F7)
                      : const Color(0xFFECFDF5),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: widget.withMe
                        ? const Color(0xFFDBE5F0)
                        : const Color(0xFFD1FAE5),
                  ),
                ),
                child: Icon(
                  Icons.menu_book_outlined,
                  color: widget.withMe ? navy2 : emerald,
                  size: 22,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      (book['member_name'] ?? '').toString(),
                      style: const TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w700,
                        color: ink,
                      ),
                    ),
                    if (book['returned_at'] != null) ...[
                      const SizedBox(height: 5),
                      pillChip(
                        formatDateBn(dhakaDateOfIso(book['returned_at'])),
                        const Color(0xFF047857),
                      ),
                    ],
                  ],
                ),
              ),
              FilledButton.icon(
                onPressed: widget.withMe ? widget.onReturn : widget.onUnreturn,
                icon: const Icon(Icons.swap_horiz, size: 17),
                label: Text(widget.withMe ? 'ফেরত দিয়েছি' : 'ফিরিয়ে আনো'),
                style: FilledButton.styleFrom(
                  backgroundColor: widget.withMe ? navy2 : emerald,
                  minimumSize: const Size(0, 42),
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(11),
                  ),
                  textStyle: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              SizedBox(
                width: 118,
                child: FormDropdown(
                  value: status,
                  hint: 'রানিং',
                  options: const [('running', 'রানিং'), ('cancelled', 'বাতিল')],
                  onChanged: (v) {
                    if (v.isNotEmpty && v != status) widget.onStatus(v);
                  },
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: _note,
                  focusNode: _noteFocus,
                  decoration: fieldDecoration('কারণ/নোট...'),
                  textInputAction: TextInputAction.done,
                  onSubmitted: (_) => _noteFocus.unfocus(),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ── Add book modal port ─────────────────────────────────────────────
class _BookForm extends StatefulWidget {
  final AppData data;
  const _BookForm({required this.data});

  @override
  State<_BookForm> createState() => _BookFormState();
}

class _BookFormState extends State<_BookForm> {
  String _voNumber = '';
  String _memberName = '';
  String _status = 'running';
  bool _saving = false;
  final _note = TextEditingController();

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  List<DbRow> get _voMembers => _voNumber.isEmpty
      ? []
      : widget.data.members
            .where((m) => m['vo_number'].toString() == _voNumber)
            .toList();

  Future<void> _submit() async {
    final error = validateBookForm(_memberName, _voNumber);
    if (error != null) {
      showSnack(context, error, error: true);
      return;
    }
    setState(() => _saving = true);
    final r = await BookService.add(
      bookFormPayload(
        memberName: _memberName,
        voNumber: _voNumber,
        membershipStatus: _status,
        note: _note.text,
      ),
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (reportResult(context, r, 'বই সফলভাবে যোগ করা হয়েছে!')) {
      Navigator.of(context).pop(true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return FormSheet(
      title: 'নতুন বই যোগ করুন',
      subtitle: 'সদস্যের বই সংগ্রহে যোগ হবে',
      icon: Icons.menu_book_outlined,
      saving: _saving,
      submitLabel: 'বই যোগ করুন',
      onCancel: () => Navigator.of(context).pop(false),
      onSubmit: _submit,
      children: [
        const FormFieldLabel('ভিও নম্বর', required: true),
        FormDropdown(
          value: _voNumber,
          hint: 'ভিও সিলেক্ট করুন',
          options: [
            for (final vo in widget.data.voGroups)
              (
                vo['vo_number'].toString(),
                'VO-${vo['vo_number']}${(vo['vo_name'] ?? '').toString().isNotEmpty ? ' (${vo['vo_name']})' : ''}',
              ),
          ],
          onChanged: (v) => setState(() {
            _voNumber = v;
            _memberName = '';
          }),
        ),
        const SizedBox(height: 16),
        const FormFieldLabel('সদস্যের নাম ও ঠিকানা', required: true),
        FormDropdown(
          value: _memberName,
          hint: _voNumber.isEmpty
              ? 'আগে ভিও সিলেক্ট করুন'
              : 'সদস্য সিলেক্ট করুন',
          options: [
            for (final m in _voMembers)
              (
                (m['full_name'] ?? '').toString(),
                '${m['full_name']}${(m['village'] ?? '').toString().isNotEmpty ? ' - ${m['village']}' : ''}${(m['member_number'] ?? '').toString().isNotEmpty ? ' (#${m['member_number']})' : ''}',
              ),
          ],
          onChanged: _voNumber.isEmpty
              ? null
              : (v) => setState(() => _memberName = v),
        ),
        const SizedBox(height: 16),
        const FormFieldLabel('নোট / কারণ (ঐচ্ছিক)'),
        TextField(
          controller: _note,
          decoration: fieldDecoration('কেন সংগ্রহ করা হলো?'),
        ),
        const SizedBox(height: 16),
        const FormFieldLabel('সদস্যপদ অবস্থা'),
        SegmentTabs(
          index: _status == 'running' ? 0 : 1,
          onChanged: (i) =>
              setState(() => _status = i == 0 ? 'running' : 'cancelled'),
          tabs: const [
            (
              icon: Icons.check_circle_outline,
              label: 'রানিং',
              activeColor: emerald,
            ),
            (icon: Icons.cancel_outlined, label: 'বাতিল', activeColor: danger),
          ],
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}
