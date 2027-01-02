// CashCalculator.jsx port: ১০০০–৫ টাকার নোট, সংখ্যা × মূল্য, মোট টাকা
// ও মোট নোট, সেইভ/ডিলিট/রিসেট। Web localStorage-এ সেইভ করে; মোবাইলে
// localStorage নেই বলে সেইভ করা হিসাব অ্যাপ চলাকালীন মেমোরিতে থাকে
// (অ্যাপ বন্ধ হলে মুছে যায়) — dashboard ও drawer দুই জায়গাতেই একই।
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../logic.dart';
import 'foundation.dart';

class CashCalculator extends StatefulWidget {
  const CashCalculator({super.key});

  /// সেইভ করা counts (web-এর taka_calculator_counts-এর মোবাইল রূপ)
  static Map<int, String>? savedCounts;

  @override
  State<CashCalculator> createState() => _CashCalculatorState();
}

class _CashCalculatorState extends State<CashCalculator> {
  late final Map<int, TextEditingController> _controllers;

  @override
  void initState() {
    super.initState();
    final saved = CashCalculator.savedCounts ?? const <int, String>{};
    _controllers = {
      for (final d in cashDenominations)
        d.$1: TextEditingController(text: saved[d.$1] ?? ''),
    };
    for (final c in _controllers.values) {
      c.addListener(() => setState(() {}));
    }
  }

  @override
  void dispose() {
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  Map<int, String> get _counts =>
      _controllers.map((k, c) => MapEntry(k, c.text));

  void _reset() {
    for (final c in _controllers.values) {
      c.clear();
    }
  }

  void _save() {
    CashCalculator.savedCounts = _counts;
    showSnack(context, 'হিসাব সেইভ করা হয়েছে!');
  }

  void _delete() {
    CashCalculator.savedCounts = null;
    _reset();
    showSnack(context, 'সেইভ করা হিসাব ডিলিট করা হয়েছে!');
  }

  Widget _actionBtn(
    IconData icon,
    String label,
    String tooltip,
    Color color,
    VoidCallback onTap,
  ) {
    return OutlinedButton.icon(
      onPressed: onTap,
      icon: Icon(icon, size: 16),
      label: Text(label),
      style: OutlinedButton.styleFrom(
        foregroundColor: color,
        side: BorderSide(color: color.withValues(alpha: 0.4)),
        backgroundColor: color.withValues(alpha: 0.06),
        minimumSize: const Size(0, 38),
        padding: const EdgeInsets.symmetric(horizontal: 11),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
        textStyle: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final totals = cashTotals(_counts);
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
                  gradient: const LinearGradient(
                    colors: [Color(0xFF0D1F3C), Color(0xFF123A6E)],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.calculate_outlined,
                  color: emeraldLight,
                  size: 22,
                ),
              ),
              const SizedBox(width: 11),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'টাকা ক্যালকুলেটর',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                        color: ink,
                      ),
                    ),
                    Text(
                      'নোটের সংখ্যা লিখলেই মোট হিসাব',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: Color(0xFF94A3B8),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 7,
            runSpacing: 7,
            children: [
              _actionBtn(
                Icons.save_outlined,
                'সেইভ',
                'সেইভ করুন',
                emerald,
                _save,
              ),
              _actionBtn(
                Icons.delete_outline,
                'ডিলিট',
                'ডিলিট করুন',
                danger,
                _delete,
              ),
              _actionBtn(
                Icons.restart_alt,
                'রিসেট',
                'মুছে ফেলুন',
                const Color(0xFF475569),
                _reset,
              ),
            ],
          ),
          const SizedBox(height: 12),
          for (final d in totals.details) ...[
            _row(d),
            const SizedBox(height: 8),
          ],
          const SizedBox(height: 4),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF081426), navy2, Color(0xFF0A3D3A)],
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.14),
                    ),
                  ),
                  child: const Icon(
                    Icons.payments_outlined,
                    color: Color(0xFFF5D08A),
                    size: 23,
                  ),
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'মোট টাকা',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        'মোট নোট: ${formatBnNumber(totals.totalNotes)}টি',
                        style: const TextStyle(
                          color: Color(0xCCCBE1DB),
                          fontSize: 11.5,
                        ),
                      ),
                    ],
                  ),
                ),
                Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: formatBnNumber(totals.grandTotal)),
                      const TextSpan(
                        text: ' ৳',
                        style: TextStyle(color: emeraldLight, fontSize: 15),
                      ),
                    ],
                  ),
                  style: const TextStyle(
                    color: Color(0xFFF5D08A),
                    fontSize: 26,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _row(({int value, String label, int count, int total}) d) {
    final active = d.count > 0;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: active ? const Color(0xFFF0FDF9) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: active ? const Color(0xFFA7F3D0) : const Color(0xFFEEF2F7),
        ),
      ),
      child: Row(
        children: [
          SizedBox(
            width: 82,
            child: Text(
              d.label,
              style: const TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: ink,
              ),
            ),
          ),
          const Text('×', style: TextStyle(color: Color(0xFF94A3B8))),
          const SizedBox(width: 8),
          SizedBox(
            width: 76,
            child: TextField(
              controller: _controllers[d.value],
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              textAlign: TextAlign.center,
              decoration: fieldDecoration('০').copyWith(
                contentPadding: const EdgeInsets.symmetric(vertical: 10),
              ),
            ),
          ),
          const SizedBox(width: 8),
          const Text('=', style: TextStyle(color: Color(0xFF94A3B8))),
          const SizedBox(width: 8),
          Expanded(
            child: Text.rich(
              TextSpan(
                children: [
                  TextSpan(text: formatBnNumber(d.total)),
                  TextSpan(
                    text: ' ৳',
                    style: TextStyle(
                      color: active ? emerald : const Color(0xFFCBD5E1),
                    ),
                  ),
                ],
              ),
              textAlign: TextAlign.right,
              style: TextStyle(
                fontSize: 14.5,
                fontWeight: FontWeight.w800,
                color: active ? ink : const Color(0xFF94A3B8),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Drawer থেকে খোলার জন্য আলাদা page (dashboard-এ embedded-ও আছে)
class CashCalculatorScreen extends StatelessWidget {
  const CashCalculatorScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ReportScaffold(
      title: 'টাকা ক্যালকুলেটর',
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: const [
          PageBanner(
            title: 'টাকা ক্যালকুলেটর',
            sub: 'নোটের সংখ্যা লিখলেই মোট হিসাব',
          ),
          SizedBox(height: 16),
          CashCalculator(),
        ],
      ),
    );
  }
}
