// AllMembersPage.jsx port: search, VO/বকেয়া/কল filter, ৬০ করে
// "আরো দেখান", নতুন সদস্য, auto-overdue (useMembers)।
import 'package:flutter/material.dart';

import '../logic.dart';
import 'foundation.dart';
import 'member_card.dart';

class MembersScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const MembersScreen({super.key, required this.data, required this.onRefresh});

  @override
  State<MembersScreen> createState() => _MembersScreenState();
}

class _MembersScreenState extends State<MembersScreen> {
  String _query = '';
  int? _filterVo;
  String _filterDue = '';
  String _filterCalled = '';
  bool _showFilters = false;
  int _visibleCount = 60;
  bool _autoOverdueChecked = false;
  int _searchReset = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _autoOverdue());
  }

  Future<void> _autoOverdue() async {
    if (_autoOverdueChecked) return;
    _autoOverdueChecked = true;
    final changed = await MemberService.markAutoOverdue(widget.data.members);
    if (changed) await widget.onRefresh();
  }

  void _resetVisible() => _visibleCount = 60;

  @override
  Widget build(BuildContext context) {
    final data = widget.data;
    final filtered = filterMembers(
      data.activeMembers,
      query: _query,
      voNumber: _filterVo,
      filterDue: _filterDue,
      filterCalled: _filterCalled,
    );
    final visible = filtered.take(_visibleCount).toList();
    final hasFilters =
        _query.isNotEmpty ||
        _filterVo != null ||
        _filterDue.isNotEmpty ||
        _filterCalled.isNotEmpty;
    final activeFilterCount = [
      _filterVo != null,
      _filterDue.isNotEmpty,
      _filterCalled.isNotEmpty,
    ].where((v) => v).length;
    final ops = MemberOps(
      context: context,
      data: data,
      onRefresh: widget.onRefresh,
    );

    return RefreshIndicator(
      color: emerald,
      onRefresh: () async => widget.onRefresh(),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          PageBanner(
            title: 'সকল সদস্য',
            sub:
                'মোট ${bengaliDigits(filtered.length)} জন সদস্য${hasFilters ? ' (ফিল্টার অনুযায়ী)' : ''}',
            action: FilledButton.icon(
              onPressed: () => ops.add(),
              icon: const Icon(Icons.person_add_outlined, size: 18),
              label: const Text('নতুন সদস্য'),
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
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: borderColor),
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: SearchField(
                        key: ValueKey(_searchReset),
                        hint: 'নাম বা মোবাইল নম্বর খুঁজুন...',
                        onChanged: (v) => setState(() {
                          _query = v;
                          _resetVisible();
                        }),
                      ),
                    ),
                    const SizedBox(width: 9),
                    OutlinedButton.icon(
                      onPressed: () =>
                          setState(() => _showFilters = !_showFilters),
                      icon: const Icon(Icons.filter_list, size: 18),
                      label: Text(
                        activeFilterCount > 0
                            ? 'ফিল্টার (${bengaliDigits(activeFilterCount)})'
                            : 'ফিল্টার',
                      ),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: activeFilterCount > 0
                            ? emerald
                            : muted,
                        side: BorderSide(
                          color: activeFilterCount > 0
                              ? emerald.withValues(alpha: 0.5)
                              : borderColor,
                        ),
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
                if (_showFilters || activeFilterCount > 0) ...[
                  const SizedBox(height: 11),
                  Row(
                    children: [
                      Expanded(
                        child: _filterDropdown<int?>(
                          value: _filterVo,
                          items: [
                            const DropdownMenuItem<int?>(
                              value: null,
                              child: Text('সকল ভিও'),
                            ),
                            for (final vo in data.voGroups)
                              DropdownMenuItem<int?>(
                                value: numOf(vo['vo_number']).toInt(),
                                child: Text(
                                  'VO-${numOf(vo['vo_number']).toInt().toString().padLeft(2, '0')}',
                                ),
                              ),
                          ],
                          onChanged: (v) => setState(() {
                            _filterVo = v;
                            _resetVisible();
                          }),
                        ),
                      ),
                      const SizedBox(width: 9),
                      Expanded(
                        child: _filterDropdown<String>(
                          value: _filterDue,
                          items: const [
                            DropdownMenuItem(
                              value: '',
                              child: Text('বকেয়া অবস্থা'),
                            ),
                            DropdownMenuItem(
                              value: 'due',
                              child: Text('বকেয়া আছে'),
                            ),
                            DropdownMenuItem(
                              value: 'clear',
                              child: Text('বকেয়া নেই'),
                            ),
                          ],
                          onChanged: (v) => setState(() {
                            _filterDue = v ?? '';
                            _resetVisible();
                          }),
                        ),
                      ),
                      const SizedBox(width: 9),
                      Expanded(
                        child: _filterDropdown<String>(
                          value: _filterCalled,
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
                          onChanged: (v) => setState(() {
                            _filterCalled = v ?? '';
                            _resetVisible();
                          }),
                        ),
                      ),
                    ],
                  ),
                  if (hasFilters)
                    Align(
                      alignment: Alignment.centerRight,
                      child: TextButton.icon(
                        onPressed: () => setState(() {
                        _searchReset++;
                          _query = '';
                          _filterVo = null;
                          _filterDue = '';
                          _filterCalled = '';
                          _resetVisible();
                        }),
                        icon: const Icon(Icons.clear, size: 15),
                        label: const Text('ফিল্টার মুছুন'),
                        style: TextButton.styleFrom(foregroundColor: danger),
                      ),
                    ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 14),
          if (filtered.isEmpty)
            EmptyState(
              icon: Icons.people_outline,
              title: 'কোনো সদস্য পাওয়া যায়নি',
              sub: hasFilters
                  ? 'ফিল্টার পরিবর্তন করুন বা নতুন সদস্য যোগ করুন'
                  : 'এখনো কোনো সদস্য যোগ করা হয়নি',
              action: FilledButton.icon(
                onPressed: () => ops.add(),
                icon: const Icon(Icons.person_add_outlined, size: 18),
                label: const Text('প্রথম সদস্য যোগ করুন'),
                style: FilledButton.styleFrom(backgroundColor: emerald),
              ),
            ),
          for (final m in visible)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: MemberCard(member: m, data: data, ops: ops),
            ),
          if (_visibleCount < filtered.length)
            Center(
              child: OutlinedButton(
                onPressed: () => setState(() => _visibleCount += 60),
                style: OutlinedButton.styleFrom(
                  foregroundColor: const Color(0xFF047857),
                  side: const BorderSide(color: Color(0xFFA7F3D0), width: 1.4),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(13),
                  ),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 24,
                    vertical: 14,
                  ),
                ),
                child: Text(
                  'আরো দেখান (${bengaliDigits(visible.length)} / ${bengaliDigits(filtered.length)})',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _filterDropdown<T>({
    required T value,
    required List<DropdownMenuItem<T>> items,
    required ValueChanged<T?> onChanged,
  }) {
    return DropdownButtonFormField<T>(
      initialValue: value,
      isExpanded: true,
      decoration: fieldDecoration(''),
      style: const TextStyle(fontSize: 13, color: ink),
      items: items,
      onChanged: onChanged,
    );
  }
}
