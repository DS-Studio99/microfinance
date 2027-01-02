// NotesPage.jsx port: title/content/color CRUD, edit/delete ownership
// gating, delete-এ DeleteConfirmModal (সদস্য মুছে ফেলুন লেখাসহ হুবহু)।
// Web-এ pin/category/search নেই। localStorage fallback মোবাইলে নেই:
// fetch/save/delete ব্যর্থ হলে error দেখানো হয় (নীরব local সেভ নয়)।
import 'package:flutter/material.dart';

import '../logic.dart';
import 'foundation.dart';
import 'phase_b_common.dart';

Color _hex(String h) => Color(int.parse('FF${h.substring(1)}', radix: 16));

class NotesScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const NotesScreen({super.key, required this.data, required this.onRefresh});

  @override
  State<NotesScreen> createState() => _NotesScreenState();
}

class _NotesScreenState extends State<NotesScreen> {
  List<DbRow> _notes = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    final r = await NoteService.fetch();
    if (!mounted) return;
    setState(() {
      _notes = r.rows;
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
      (_) => _NoteForm(editData: edit),
    );
    if (saved == true) await _reloadAll();
  }

  Future<void> _delete(DbRow note) async {
    final ok = await confirmDeleteMember(
      context,
      (note['title'] ?? '').toString(),
    );
    if (!ok || !mounted) return;
    final r = await NoteService.delete(note['id']);
    if (!mounted) return;
    if (r.ok) {
      await _reloadAll();
    } else {
      showSnack(context, r.errorMessage!, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PhaseBPage(
      title: 'জরুরী নোট',
      bannerTitle: 'জরুরী নোট',
      bannerSub: 'আপনার প্রয়োজনীয় সকল তথ্য এখানে লিখে রাখুন',
      chips: [('মোট', _loading ? '...' : '${_notes.length}টি')],
      bannerAction: addEntryButton('নতুন নোট', () => _openForm()),
      loading: _loading,
      error: _error,
      onRetry: _fetch,
      onPullRefresh: _reloadAll,
      children: [
        if (_notes.isEmpty)
          EmptyState(
            icon: Icons.edit_note_outlined,
            title: 'কোনো নোট নেই',
            sub: 'নতুন নোট যোগ করতে উপরের বাটনে ক্লিক করুন',
            action: FilledButton.icon(
              onPressed: () => _openForm(),
              icon: const Icon(Icons.add, size: 18),
              label: const Text('নতুন নোট'),
              style: FilledButton.styleFrom(backgroundColor: emerald),
            ),
          )
        else
          for (final note in _notes) ...[
            _noteCard(note),
            const SizedBox(height: 14),
          ],
      ],
    );
  }

  Widget _noteCard(DbRow note) {
    final (bgHex, accentHex) = noteColorFor(note['color']);
    final accent = _hex(accentHex);
    final content = (note['content'] ?? '').toString();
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
            Container(height: 4, color: accent),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: _hex(bgHex),
                          borderRadius: BorderRadius.circular(11),
                        ),
                        child: Icon(
                          Icons.push_pin_outlined,
                          color: accent,
                          size: 19,
                        ),
                      ),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Text(
                          (note['title'] ?? '').toString(),
                          style: const TextStyle(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w800,
                            color: ink,
                            height: 1.35,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (content.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      content,
                      style: const TextStyle(
                        fontSize: 13.5,
                        color: Color(0xFF334155),
                        height: 1.6,
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Icon(
                        Icons.calendar_today_outlined,
                        size: 13,
                        color: accent,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        formatDateBn(dhakaDateOfIso(note['created_at'])),
                        style: const TextStyle(fontSize: 12, color: muted),
                      ),
                      const Spacer(),
                      if (widget.data.canEdit(note))
                        OutlinedButton.icon(
                          onPressed: () => _openForm(note),
                          icon: const Icon(Icons.edit_outlined, size: 15),
                          label: const Text('সম্পাদনা'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: navy2,
                            side: const BorderSide(color: Color(0xFFDBE5F0)),
                            minimumSize: const Size(0, 38),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(11),
                            ),
                            textStyle: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      if (widget.data.canDelete(note)) ...[
                        const SizedBox(width: 7),
                        OutlinedButton.icon(
                          onPressed: () => _delete(note),
                          icon: const Icon(Icons.delete_outline, size: 15),
                          label: const Text('মুছুন'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: danger,
                            side: const BorderSide(color: Color(0xFFFECACA)),
                            minimumSize: const Size(0, 38),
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

class _NoteForm extends StatefulWidget {
  final DbRow? editData;
  const _NoteForm({this.editData});

  @override
  State<_NoteForm> createState() => _NoteFormState();
}

class _NoteFormState extends State<_NoteForm> {
  final _title = TextEditingController();
  final _content = TextEditingController();
  String _color = noteColors[0].$1;
  bool _saving = false;

  bool get _editing => widget.editData != null;

  @override
  void initState() {
    super.initState();
    final e = widget.editData;
    if (e != null) {
      _title.text = (e['title'] ?? '').toString();
      _content.text = (e['content'] ?? '').toString();
      _color = (e['color'] ?? noteColors[0].$1).toString();
    }
    _title.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _title.dispose();
    _content.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_title.text.isEmpty) return;
    setState(() => _saving = true);
    final payload = noteFormPayload(
      title: _title.text,
      content: _content.text,
      color: _color,
    );
    final r = _editing
        ? await NoteService.update(widget.editData!['id'], payload)
        : await NoteService.add(payload);
    if (!mounted) return;
    setState(() => _saving = false);
    if (r.ok) {
      Navigator.of(context).pop(true);
    } else {
      showSnack(context, r.errorMessage!, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return FormSheet(
      title: _editing ? 'নোট এডিট করুন' : 'নতুন নোট',
      subtitle: 'শিরোনাম ও বিবরণ লিখে সেভ করুন',
      icon: Icons.edit_note_outlined,
      saving: _saving,
      submitLabel: 'সেভ করুন',
      onCancel: () => Navigator.of(context).pop(false),
      // web: শিরোনাম খালি থাকলে সেভ বাটন disabled
      onSubmit: _title.text.isEmpty ? null : _submit,
      children: [
        const FormFieldLabel('শিরোনাম'),
        TextField(
          controller: _title,
          autofocus: true,
          decoration: fieldDecoration('নোটের শিরোনাম দিন...'),
        ),
        const SizedBox(height: 16),
        const FormFieldLabel('বিস্তারিত বিবরণ'),
        TextField(
          controller: _content,
          maxLines: 5,
          decoration: fieldDecoration('এখানে নোট লিখুন...'),
        ),
        const SizedBox(height: 16),
        const Row(
          children: [
            Icon(Icons.color_lens_outlined, size: 16, color: emerald),
            SizedBox(width: 6),
            Text(
              'নোটের রঙ',
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: Color(0xFF334155),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            for (final c in noteColors)
              InkWell(
                onTap: () => setState(() => _color = c.$1),
                borderRadius: BorderRadius.circular(999),
                child: Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: _hex(c.$1),
                    border: Border.all(
                      color: _color == c.$1
                          ? _hex(c.$2)
                          : const Color(0xFFDBE5F0),
                      width: _color == c.$1 ? 2.2 : 1.2,
                    ),
                  ),
                  child: _color == c.$1
                      ? Icon(Icons.check, size: 18, color: _hex(c.$2))
                      : null,
                ),
              ),
          ],
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}
