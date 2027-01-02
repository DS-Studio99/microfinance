// MemberFormModal.jsx port: field, validation, payload ও toggle হুবহু।
import 'package:flutter/material.dart';

import '../logic.dart';
import 'foundation.dart';

/// সদস্য যোগ/সম্পাদনা sheet খোলে; সফল হলে true ফেরত দেয়।
/// [defaultVoNumber] দিলে VO field lock থাকে (VO detail থেকে যোগ)।
Future<bool> showMemberForm(
  BuildContext context, {
  required AppData data,
  DbRow? editData,
  int? defaultVoNumber,
}) async {
  final result = await showFormSheet<bool>(
    context,
    (_) => _MemberFormSheet(
      data: data,
      editData: editData,
      defaultVoNumber: defaultVoNumber,
    ),
  );
  return result ?? false;
}

class _MemberFormSheet extends StatefulWidget {
  final AppData data;
  final DbRow? editData;
  final int? defaultVoNumber;
  const _MemberFormSheet({
    required this.data,
    this.editData,
    this.defaultVoNumber,
  });

  @override
  State<_MemberFormSheet> createState() => _MemberFormSheetState();
}

class _MemberFormSheetState extends State<_MemberFormSheet> {
  final _controllers = <String, TextEditingController>{};
  final _dates = <String, String>{};
  bool _isDue = false;
  bool _isCalled = false;
  bool _isLatePayer = false;
  int? _voNumber;
  Map<String, String> _errors = {};
  bool _saving = false;

  static const _textFields = [
    'full_name',
    'father_name',
    'member_number',
    'village',
    'phone_number',
    'phone_number_2',
    'phone_number_3',
    'loan_amount',
    'extra_amount',
    'extra_amount_note',
  ];
  static const _dateFields = [
    'loan_payment_date',
    'loan_disbursement_date',
    'expected_payment_date',
    'extra_amount_date',
  ];

  bool get _isEdit => widget.editData != null;

  @override
  void initState() {
    super.initState();
    final e = widget.editData;
    for (final f in _textFields) {
      _controllers[f] = TextEditingController(text: e?[f]?.toString() ?? '');
    }
    for (final f in _dateFields) {
      _dates[f] = e?[f]?.toString() ?? '';
    }
    _isDue = boolOf(e?['is_due']);
    _isCalled = boolOf(e?['is_called']);
    _isLatePayer = boolOf(e?['is_late_payer']);
    _voNumber = e != null
        ? numOf(e['vo_number']).toInt()
        : widget.defaultVoNumber;
    if (_voNumber == 0) _voNumber = null;
  }

  @override
  void dispose() {
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  Map<String, dynamic> _formMap() => {
    for (final f in _textFields) f: _controllers[f]!.text,
    for (final f in _dateFields) f: _dates[f] ?? '',
    'vo_number': _voNumber?.toString() ?? '',
    'is_due': _isDue,
    'is_called': _isCalled,
    'is_late_payer': _isLatePayer,
  };

  Future<void> _submit() async {
    final form = _formMap();
    final errs = validateMemberForm(form);
    if (errs.isNotEmpty) {
      setState(() => _errors = errs);
      return;
    }
    setState(() {
      _errors = {};
      _saving = true;
    });
    final payload = memberFormPayload(form);
    final result = _isEdit
        ? await MemberService.update(widget.editData!['id'], payload)
        : await MemberService.add(payload);
    if (!mounted) return;
    setState(() => _saving = false);
    if (result.ok) {
      showSnack(
        context,
        _isEdit
            ? 'সদস্যের তথ্য সফলভাবে আপডেট করা হয়েছে'
            : 'সদস্য সফলভাবে যোগ করা হয়েছে',
      );
      Navigator.of(context).pop(true);
    } else {
      // web modal error-এও বন্ধ হয়ে যায়; এখানে form খোলা থাকে যাতে
      // তথ্য না হারায় (toast লেখা একই)।
      showSnack(context, result.errorMessage!, error: true);
    }
  }

  Widget _text(
    String field,
    String label,
    String hint, {
    bool required = false,
    String? hintLabel,
    TextInputType? keyboard,
    int maxLines = 1,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FormFieldLabel(label, required: required, hint: hintLabel),
        TextField(
          controller: _controllers[field],
          keyboardType: keyboard,
          maxLines: maxLines,
          onChanged: (_) {
            if (_errors.containsKey(field)) {
              setState(() => _errors = {..._errors}..remove(field));
            }
          },
          decoration: fieldDecoration(hint, error: _errors[field]),
        ),
      ],
    );
  }

  Widget _date(String field, String label, {String? hintLabel}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FormFieldLabel(label, hint: hintLabel),
        DateField(
          value: _dates[field] ?? '',
          onChanged: (v) => setState(() => _dates[field] = v),
        ),
      ],
    );
  }

  Widget _pair(Widget a, Widget b) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(child: a),
        const SizedBox(width: 11),
        Expanded(child: b),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final locked = widget.defaultVoNumber != null;
    return FormSheet(
      title: _isEdit ? 'সদস্য সম্পাদনা' : 'নতুন সদস্য যোগ করুন',
      subtitle: _isEdit ? 'তথ্য পরিবর্তন করুন' : 'নতুন সদস্যের তথ্য দিন',
      icon: Icons.person_outline,
      onCancel: () => Navigator.of(context).pop(false),
      onSubmit: _submit,
      submitLabel: _isEdit ? 'আপডেট করুন' : 'সদস্য যোগ করুন',
      saving: _saving,
      children: [
        const FormSectionLabel(Icons.person_outline, 'ব্যক্তিগত তথ্য'),
        _text('full_name', 'পূর্ণ নাম', 'সদস্যের পূর্ণ নাম', required: true),
        const SizedBox(height: 11),
        _pair(
          _text(
            'member_number',
            'সদস্য নাম্বার',
            'যেমন: ০০১, M-২৫',
            hintLabel: 'অনন্য পরিচয় নম্বর',
          ),
          _text('father_name', 'স্বামী/পিতার নাম', 'স্বামী বা পিতার নাম'),
        ),
        const SizedBox(height: 11),
        _pair(
          _text(
            'phone_number',
            'প্রধান মোবাইল নম্বর',
            '০১XXXXXXXXX',
            keyboard: TextInputType.phone,
          ),
          _text(
            'phone_number_2',
            'বিকল্প মোবাইল নম্বর ১',
            '০১XXXXXXXXX',
            keyboard: TextInputType.phone,
          ),
        ),
        const SizedBox(height: 11),
        _text(
          'phone_number_3',
          'বিকল্প মোবাইল নম্বর ২',
          '০১XXXXXXXXX',
          keyboard: TextInputType.phone,
        ),
        const SizedBox(height: 18),
        const FormSectionLabel(Icons.location_on_outlined, 'ঠিকানা'),
        _text('village', 'সদস্য ঠিকানা', 'সম্পূর্ণ ঠিকানা লিখুন'),
        const SizedBox(height: 18),
        const FormSectionLabel(Icons.attach_money, 'ঋণ তথ্য'),
        _pair(
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const FormFieldLabel('ভিও নম্বর', required: true),
              DropdownButtonFormField<int>(
                initialValue: _voNumber,
                isExpanded: true,
                hint: const Text(
                  'ভিও নির্বাচন করুন',
                  style: TextStyle(color: Color(0xFF94A3B8), fontSize: 13.5),
                ),
                decoration: fieldDecoration('', error: _errors['vo_number']),
                items: [
                  for (final vo in widget.data.voGroups)
                    DropdownMenuItem<int>(
                      value: numOf(vo['vo_number']).toInt(),
                      child: Text(
                        'VO-${numOf(vo['vo_number']).toInt().toString().padLeft(2, '0')}'
                        '${(vo['vo_name']?.toString().isNotEmpty ?? false) ? ' (${vo['vo_name']})' : ''}',
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 13.5, color: ink),
                      ),
                    ),
                ],
                onChanged: locked
                    ? null
                    : (v) => setState(() {
                        _voNumber = v;
                        _errors = {..._errors}..remove('vo_number');
                      }),
              ),
            ],
          ),
          _text(
            'loan_amount',
            'ঋণের পরিমাণ (৳)',
            'পরিমাণ',
            keyboard: const TextInputType.numberWithOptions(decimal: true),
          ),
        ),
        const SizedBox(height: 11),
        _pair(
          _date('loan_payment_date', 'কিস্তির নির্ধারিত তারিখ'),
          _date(
            'expected_payment_date',
            'কিস্তি পাওয়ার সম্ভব্য তারিখ',
            hintLabel: 'কল পরবর্তী তারিখ',
          ),
        ),
        const SizedBox(height: 11),
        _date(
          'loan_disbursement_date',
          'ঋণ বিতরণের তারিখ',
          hintLabel: 'বিতরণের তারিখ',
        ),
        const SizedBox(height: 18),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: const Color(0xFFFFFBEB),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFFDE68A), width: 1.4),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const FormSectionLabel(
                Icons.currency_exchange_outlined,
                'অতিরিক্ত পাওনা',
                amber: true,
              ),
              _pair(
                _text(
                  'extra_amount',
                  'পাওনার পরিমাণ (৳)',
                  'পরিমাণ',
                  keyboard: const TextInputType.numberWithOptions(
                    decimal: true,
                  ),
                ),
                _date('extra_amount_date', 'পাওনার তারিখ'),
              ),
              const SizedBox(height: 11),
              _text(
                'extra_amount_note',
                'নোট / বিবরণ',
                'পাওনার কারণ বা বিস্তারিত বিবরণ লিখুন...',
                maxLines: 2,
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        FormToggleRow(
          label: 'বকেয়া আছে',
          icon: Icons.warning_amber_outlined,
          color: danger,
          value: _isDue,
          onChanged: (v) => setState(() => _isDue = v),
        ),
        const SizedBox(height: 9),
        FormToggleRow(
          label: 'নিয়মিত লেটকারী',
          icon: Icons.schedule_outlined,
          color: danger,
          value: _isLatePayer,
          onChanged: (v) => setState(() => _isLatePayer = v),
        ),
        const SizedBox(height: 9),
        FormToggleRow(
          label: 'কল করা হয়েছে',
          icon: Icons.phone_outlined,
          color: emerald,
          value: _isCalled,
          onChanged: (v) => setState(() => _isCalled = v),
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}
