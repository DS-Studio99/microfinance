// SettingsPage.jsx port: অ্যাকাউন্ট কার্ড, নিজের ডাটা এডিট/ডিলিট
// toggle (profiles-এ সংরক্ষিত, authStore.updateOwnToggles), admin-only
// ব্যাকআপ/রিস্টোর (ম্যানুয়াল ফাইল + ক্লাউড তালিকা), সতর্কতা banner।
// Web settings-এ logout নেই (sidebar-এ আছে) — এখানেও নেই, drawer-এ আছে।
// ম্যানুয়াল ব্যাকআপ web-এ download; মোবাইলে share sheet দিয়ে সেভ/শেয়ার।
import 'dart:convert';
import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show FileObject;

import '../backup.dart';
import '../logic.dart';
import 'foundation.dart';

// Settings footer-এ দেখানো version; pubspec-এর সঙ্গে মিলিয়ে রাখতে হবে।
const _appVersionLabel = '1.1.2';

class SettingsScreen extends StatefulWidget {
  final AppData data;
  final RefreshData onRefresh;
  const SettingsScreen({
    super.key,
    required this.data,
    required this.onRefresh,
  });

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late bool _allowEdit = widget.data.allowOwnEdit;
  late bool _allowDelete = widget.data.allowOwnDelete;
  String? _pendingToggle; // 'edit' | 'delete'
  bool _backupLoading = false;
  bool _restoreLoading = false;
  bool _fetchingBackups = false;
  List<FileObject> _cloudBackups = [];

  bool get _isAdmin => widget.data.role == 'admin';

  @override
  void initState() {
    super.initState();
    _loadCloudBackups();
  }

  Future<void> _loadCloudBackups() async {
    setState(() => _fetchingBackups = true);
    try {
      final files = await getCloudBackups();
      if (mounted) setState(() => _cloudBackups = files);
    } catch (_) {
      // web: console.error শুধু, তালিকা আগের মতোই থাকে
    } finally {
      if (mounted) setState(() => _fetchingBackups = false);
    }
  }

  Future<void> _pullRefresh() async {
    await _loadCloudBackups();
    await widget.onRefresh();
  }

  // authStore.updateOwnToggles: profiles update সফল হলেই local state বদলায়
  Future<void> _toggle(String which) async {
    if (_pendingToggle != null) return;
    final userId = widget.data.userId;
    setState(() => _pendingToggle = which);
    try {
      if (userId == null) throw Exception('login নেই');
      final patch = which == 'edit'
          ? {'allow_own_edit': !_allowEdit}
          : {'allow_own_delete': !_allowDelete};
      await db.from('profiles').update(patch).eq('id', userId);
      if (!mounted) return;
      setState(() {
        if (which == 'edit') {
          _allowEdit = !_allowEdit;
          widget.data.allowOwnEdit = _allowEdit;
        } else {
          _allowDelete = !_allowDelete;
          widget.data.allowOwnDelete = _allowDelete;
        }
      });
    } catch (_) {
      if (mounted) {
        showSnack(
          context,
          'সেটিং সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।',
          error: true,
        );
      }
    } finally {
      if (mounted) setState(() => _pendingToggle = null);
    }
  }

  String _errText(Object e) {
    if (e is BackupException) return e.message;
    final s = e.toString();
    return s.startsWith('Exception: ') ? s.substring(11) : s;
  }

  Future<void> _handleBackup() async {
    if (!_isAdmin) {
      showSnack(context, 'শুধু admin ব্যাকআপ নিতে পারবেন।', error: true);
      return;
    }
    setState(() => _backupLoading = true);
    try {
      final jsonString = await generateBackupData();
      final fileName = 'brac_backup_${todayDhaka()}.json';
      final dir = await getTemporaryDirectory();
      final file = File('${dir.path}/$fileName');
      await file.writeAsString(jsonString, flush: true);
      final result = await SharePlus.instance.share(
        ShareParams(
          files: [XFile(file.path, mimeType: 'application/json')],
          fileNameOverrides: [fileName],
          subject: fileName,
        ),
      );
      if (!mounted) return;
      if (result.status == ShareResultStatus.success) {
        showSnack(context, 'ব্যাকআপ ফাইল সেভ/শেয়ার হয়েছে!');
      }
    } catch (e) {
      if (mounted) {
        showSnack(
          context,
          'ব্যাকআপ তৈরি করা যায়নি: ${_errText(e)}',
          error: true,
        );
      }
    } finally {
      if (mounted) setState(() => _backupLoading = false);
    }
  }

  Future<void> _handleInstantCloudBackup() async {
    if (!_isAdmin) {
      showSnack(context, 'শুধু admin ব্যাকআপ নিতে পারবেন।', error: true);
      return;
    }
    setState(() => _backupLoading = true);
    try {
      final fileName =
          'manual_cloud_backup_${todayDhaka()}_${dhakaTimeString()}.json';
      final jsonString = await generateBackupData();
      await uploadBackupToCloud(jsonString, fileName);
      if (!mounted) return;
      showSnack(context, 'ক্লাউডে ব্যাকআপ সফলভাবে সেভ হয়েছে!');
      await _loadCloudBackups();
    } catch (e) {
      if (mounted) {
        showSnack(
          context,
          'ক্লাউডে ব্যাকআপ সেভ করা যায়নি: ${_errText(e)}',
          error: true,
        );
      }
    } finally {
      if (mounted) setState(() => _backupLoading = false);
    }
  }

  Future<void> _showRestoreResult(RestoreResult result) async {
    final message = describeRestoreResult(result);
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: Row(
          children: [
            Icon(
              result.allOk
                  ? Icons.check_circle_outline
                  : Icons.warning_amber_outlined,
              color: result.allOk ? emerald : danger,
              size: 23,
            ),
            const SizedBox(width: 9),
            const Text(
              'রিস্টোরের ফলাফল',
              style: TextStyle(
                fontSize: 16.5,
                fontWeight: FontWeight.w800,
                color: ink,
              ),
            ),
          ],
        ),
        content: SingleChildScrollView(
          child: Text(
            message,
            style: const TextStyle(fontSize: 13.5, color: muted, height: 1.6),
          ),
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            style: FilledButton.styleFrom(
              backgroundColor: result.allOk ? emerald : danger,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(11),
              ),
            ),
            child: const Text('ঠিক আছে'),
          ),
        ],
      ),
    );
    // web সফল হলে page reload করে; মোবাইলে shell data + তালিকা refresh
    if (result.allOk) {
      await widget.onRefresh();
      await _loadCloudBackups();
    }
  }

  Future<void> _runRestore(dynamic backupData) async {
    setState(() => _restoreLoading = true);
    try {
      final result = await restoreDataToDB(backupData);
      if (mounted) await _showRestoreResult(result);
    } catch (e) {
      if (mounted) {
        showSnack(
          context,
          e is BackupException
              ? e.message
              : 'ফাইলটি সঠিক নয় অথবা রিস্টোর করতে সমস্যা হয়েছে।',
          error: true,
        );
      }
    } finally {
      if (mounted) setState(() => _restoreLoading = false);
    }
  }

  Future<void> _handleRestoreFromFile() async {
    if (!_isAdmin) {
      showSnack(context, 'শুধু admin রিস্টোর করতে পারবেন।', error: true);
      return;
    }
    final picked = await FilePicker.pickFile(
      type: FileType.custom,
      allowedExtensions: ['json'],
    );
    if (picked == null || !mounted) return;
    final ok = await confirmDialog(
      context,
      title: 'রিস্টোর নিশ্চিত করুন',
      message: 'আপনি কি নিশ্চিত যে আপনি এই ব্যাকআপ থেকে ডাটা রিস্টোর করতে চান? এটি সাইটের বর্তমান ডাটা ওভাররাইট করবে! রিস্টোরের আগে বর্তমান ডাটার একটি ব্যাকআপ ক্লাউডে রাখা হবে।',
      confirmLabel: 'রিস্টোর করুন',
      dangerAction: true,
    );
    if (!ok || !mounted) return;
    final dynamic backupData;
    try {
      final bytes = await picked.readAsBytes();
      backupData = jsonDecode(utf8.decode(bytes));
    } catch (_) {
      if (mounted) {
        showSnack(context, 'ফাইলটি পড়তে সমস্যা হয়েছে।', error: true);
      }
      return;
    }
    await _runRestore(backupData);
  }

  Future<void> _handleCloudRestore(String fileName) async {
    if (!_isAdmin) {
      showSnack(context, 'শুধু admin রিস্টোর করতে পারবেন।', error: true);
      return;
    }
    final ok = await confirmDialog(
      context,
      title: 'রিস্টোর নিশ্চিত করুন',
      message:
          "আপনি কি নিশ্চিত যে আপনি '$fileName' থেকে ডাটা রিস্টোর করতে চান? এটি সাইটের বর্তমান ডাটা ওভাররাইট করবে! রিস্টোরের আগে বর্তমান ডাটার একটি ব্যাকআপ ক্লাউডে রাখা হবে।",
      confirmLabel: 'রিস্টোর করুন',
      dangerAction: true,
    );
    if (!ok || !mounted) return;
    setState(() => _restoreLoading = true);
    try {
      final backupData = await fetchCloudBackupData(fileName);
      if (!mounted) return;
      setState(() => _restoreLoading = false);
      await _runRestore(backupData);
    } catch (e) {
      if (mounted) {
        setState(() => _restoreLoading = false);
        showSnack(
          context,
          e is BackupException
              ? e.message
              : 'ক্লাউড থেকে রিস্টোর করতে সমস্যা হয়েছে।',
          error: true,
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final email = widget.data.email;
    final role = widget.data.role;
    final roleLabel = role == 'admin'
        ? 'অ্যাডমিন'
        : role == 'staff'
        ? 'স্টাফ'
        : null;
    return ReportScaffold(
      title: 'সেটিংস ও ব্যাকআপ',
      body: RefreshIndicator(
        color: emerald,
        onRefresh: _pullRefresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            // ── Header banner + account card ──
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xFF081426), navy2, Color(0xFF0A3D3A)],
                ),
                borderRadius: BorderRadius.circular(20),
                boxShadow: const [
                  BoxShadow(
                    color: Color(0x59081426),
                    blurRadius: 24,
                    offset: Offset(0, 10),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Emblem(size: 52),
                      const SizedBox(width: 13),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(
                                  'সেটিংস',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 21,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                SizedBox(width: 8),
                                Icon(
                                  Icons.settings_outlined,
                                  color: Color(0xFF34D399),
                                  size: 19,
                                ),
                              ],
                            ),
                            SizedBox(height: 2),
                            Text(
                              'সিস্টেমের বিভিন্ন নিয়ন্ত্রণ অপশন',
                              style: TextStyle(
                                color: Color(0xB8FFFFFF),
                                fontSize: 12.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  if (email.isNotEmpty) ...[
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.07),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.14),
                        ),
                      ),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 18,
                            backgroundColor: emerald,
                            child: Text(
                              email[0].toUpperCase(),
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w800,
                                fontSize: 15,
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  email,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: Color(0xFFF1F5F9),
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                if (roleLabel != null) ...[
                                  const SizedBox(height: 2),
                                  Row(
                                    children: [
                                      Icon(
                                        role == 'admin'
                                            ? Icons
                                                  .admin_panel_settings_outlined
                                            : Icons.person_outline,
                                        size: 13,
                                        color: role == 'admin'
                                            ? const Color(0xFFF5D08A)
                                            : emeraldLight,
                                      ),
                                      const SizedBox(width: 4),
                                      Text(
                                        '$roleLabel অ্যাকাউন্ট',
                                        style: TextStyle(
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w700,
                                          color: role == 'admin'
                                              ? const Color(0xFFF5D08A)
                                              : emeraldLight,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Container(height: 2, color: gold.withValues(alpha: 0.85)),
                ],
              ),
            ),
            const SizedBox(height: 16),
            // ── Permissions ──
            _card(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const _SectionHeader(
                    icon: Icons.security_outlined,
                    iconBg: Color(0xFFECFDF5),
                    iconColor: emerald,
                    title: 'ডাটা সম্পাদনা ও মুছে ফেলা',
                    desc: 'প্রতিটি ইউজার শুধু নিজের যোগ করা ডাটা এডিট/ডিলিট করতে পারবে, অন্য ইউজারের ডাটা কখনোই নয়। এই টগল দিয়ে আপনি নিজের ডাটার এডিট/ডিলিট অন/অফ করতে পারবেন — অফ থাকলে নিজের ডাটাও এডিট/ডিলিট হবে না।',
                  ),
                  _ToggleRow(
                    icon: Icons.edit_note_outlined,
                    label: 'নিজের ডাটা এডিট করতে পারব',
                    checked: _allowEdit,
                    pending: _pendingToggle == 'edit',
                    onToggle: () => _toggle('edit'),
                  ),
                  const SizedBox(height: 10),
                  _ToggleRow(
                    icon: Icons.delete_outline,
                    label: 'নিজের ডাটা ডিলিট করতে পারব',
                    checked: _allowDelete,
                    pending: _pendingToggle == 'delete',
                    dangerRow: true,
                    onToggle: () => _toggle('delete'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            // ── Backup & restore ──
            _card(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const _SectionHeader(
                    icon: Icons.backup_outlined,
                    iconBg: Color(0xFFEFF6FF),
                    iconColor: Color(0xFF2563EB),
                    title: 'ডাটা ব্যাকআপ ও রিস্টোর',
                    badge: _AdminBadge(),
                    desc: 'আপনার সাইটের সকল তথ্য (সদস্য, ভিও, লোন, কালেকশন ও নোট) একটি ফাইলে ব্যাকআপ করে রাখতে পারবেন এবং পরবর্তীতে যেকোনো সময় তা রিস্টোর করতে পারবেন।',
                  ),
                  _primaryButton(
                    icon: Icons.cloud_download_outlined,
                    label: _backupLoading
                        ? 'ম্যানুয়াল ব্যাকআপ তৈরি হচ্ছে...'
                        : 'ম্যানুয়াল ব্যাকআপ ডাউনলোড করুন',
                    loading: _backupLoading,
                    onTap: _handleBackup,
                  ),
                  const SizedBox(height: 12),
                  _dangerOutlineButton(
                    icon: Icons.cloud_upload_outlined,
                    label: _restoreLoading
                        ? 'রিস্টোর হচ্ছে...'
                        : 'ম্যানুয়াল ব্যাকআপ থেকে রিস্টোর করুন',
                    loading: _restoreLoading,
                    onTap: _handleRestoreFromFile,
                  ),
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 13,
                      vertical: 11,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFFBEB),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFFDE68A)),
                    ),
                    child: const Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(
                          Icons.warning_amber_outlined,
                          color: Color(0xFFD97706),
                          size: 18,
                        ),
                        SizedBox(width: 9),
                        Expanded(
                          child: Text(
                            'সতর্কতা: রিস্টোর করলে বর্তমান ডাটার সাথে ব্যাকআপ ডাটা যুক্ত হবে এবং ওভাররাইট হতে পারে। রিস্টোরের আগে বর্তমান ডাটার একটি ব্যাকআপ ক্লাউডে রাখা হয়।',
                            style: TextStyle(
                              fontSize: 12.5,
                              color: Color(0xFF92400E),
                              height: 1.6,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  const Divider(height: 1, color: borderColor),
                  const SizedBox(height: 16),
                  // Cloud backups
                  Row(
                    children: [
                      const Icon(Icons.history, color: emerald, size: 19),
                      const SizedBox(width: 7),
                      const Text(
                        'ক্লাউড ব্যাকআপ তালিকা',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                          color: ink,
                        ),
                      ),
                      if (_cloudBackups.isNotEmpty) ...[
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 1,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: const Color(0xFFA7F3D0)),
                          ),
                          child: Text(
                            '${_cloudBackups.length}টি',
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF047857),
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: _smallButton(
                          icon: Icons.cloud_upload_outlined,
                          label: 'এখনি ব্যাকআপ নিন',
                          emeraldStyle: true,
                          loading: _backupLoading,
                          onTap: _handleInstantCloudBackup,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _smallButton(
                          icon: Icons.refresh,
                          label: 'রিফ্রেশ',
                          loading: _fetchingBackups,
                          onTap: _loadCloudBackups,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (_fetchingBackups)
                    _emptyBox(
                      child: const Column(
                        children: [
                          SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              color: emerald,
                              strokeWidth: 2.5,
                            ),
                          ),
                          SizedBox(height: 9),
                          Text(
                            'লোড হচ্ছে...',
                            style: TextStyle(fontSize: 13, color: muted),
                          ),
                        ],
                      ),
                    )
                  else if (_cloudBackups.isEmpty)
                    _emptyBox(
                      child: const Text(
                        'কোনো ক্লাউড ব্যাকআপ পাওয়া যায়নি।',
                        style: TextStyle(fontSize: 13.5, color: muted),
                      ),
                    )
                  else
                    for (var i = 0; i < _cloudBackups.length; i++) ...[
                      if (i > 0) const SizedBox(height: 9),
                      _cloudItem(_cloudBackups[i], i == 0),
                    ],
                  const SizedBox(height: 13),
                  const Text(
                    'সিস্টেম প্রতিদিন স্বয়ংক্রিয়ভাবে ব্যাকআপ নেয় এবং শেষের ১০ দিনের ব্যাকআপ সংরক্ষণ করে।',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 12,
                      color: Color(0xFF94A3B8),
                      height: 1.6,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),
            const Text(
              'SM BRAC PANEL · সংস্করণ v$_appVersionLabel',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _card({required Widget child}) => Container(
    padding: const EdgeInsets.all(18),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: borderColor),
      boxShadow: const [
        BoxShadow(
          color: Color(0x0F0D2B52),
          blurRadius: 12,
          offset: Offset(0, 2),
        ),
      ],
    ),
    child: child,
  );

  Widget _emptyBox({required Widget child}) => Container(
    width: double.infinity,
    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 22),
    decoration: BoxDecoration(
      color: const Color(0xFFF8FAFC),
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: borderColor),
    ),
    child: Center(child: child),
  );

  Widget _primaryButton({
    required IconData icon,
    required String label,
    required bool loading,
    required VoidCallback onTap,
  }) => SizedBox(
    height: 52,
    child: FilledButton.icon(
      onPressed: loading ? null : onTap,
      style: FilledButton.styleFrom(
        backgroundColor: emerald,
        disabledBackgroundColor: emerald.withValues(alpha: 0.65),
        foregroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
        textStyle: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700),
      ),
      icon: loading
          ? const SizedBox(
              width: 18,
              height: 18,
              child: CircularProgressIndicator(
                color: Colors.white,
                strokeWidth: 2.5,
              ),
            )
          : Icon(icon, size: 21),
      label: Text(label),
    ),
  );

  Widget _dangerOutlineButton({
    required IconData icon,
    required String label,
    required bool loading,
    required VoidCallback onTap,
  }) => SizedBox(
    height: 52,
    child: OutlinedButton.icon(
      onPressed: loading ? null : onTap,
      style: OutlinedButton.styleFrom(
        foregroundColor: const Color(0xFFB91C1C),
        side: const BorderSide(color: Color(0xFFFECACA), width: 1.5),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
        textStyle: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700),
      ),
      icon: loading
          ? const SizedBox(
              width: 18,
              height: 18,
              child: CircularProgressIndicator(color: danger, strokeWidth: 2.5),
            )
          : Icon(icon, size: 21),
      label: Text(label),
    ),
  );

  Widget _smallButton({
    required IconData icon,
    required String label,
    bool emeraldStyle = false,
    required bool loading,
    required VoidCallback onTap,
  }) => SizedBox(
    height: 44,
    child: OutlinedButton.icon(
      onPressed: loading ? null : onTap,
      style: OutlinedButton.styleFrom(
        backgroundColor: emeraldStyle
            ? const Color(0xFFECFDF5)
            : const Color(0xFFF8FAFC),
        foregroundColor: emeraldStyle
            ? const Color(0xFF047857)
            : const Color(0xFF334155),
        side: BorderSide(
          color: emeraldStyle
              ? const Color(0xFFA7F3D0)
              : const Color(0xFFE2E8F0),
        ),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        textStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
      ),
      icon: loading
          ? const SizedBox(
              width: 15,
              height: 15,
              child: CircularProgressIndicator(
                color: emerald,
                strokeWidth: 2.2,
              ),
            )
          : Icon(icon, size: 16),
      label: Text(label),
    ),
  );

  Widget _cloudItem(FileObject file, bool latest) {
    final name = file.name;
    final created = DateTime.tryParse(file.createdAt ?? '');
    final size = (file.metadata?['size'] as num?) ?? 0;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 11),
      decoration: BoxDecoration(
        color: latest ? const Color(0xFFF0FDF9) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: latest ? const Color(0xFFBBF7D0) : const Color(0xFFE2E8F0),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: latest ? const Color(0xFFD1FAE5) : const Color(0xFFEEF2F6),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(
              latest ? Icons.check_circle_outline : Icons.history,
              size: 20,
              color: latest ? emerald : muted,
            ),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text.rich(
                  TextSpan(
                    text: name,
                    children: [
                      if (latest)
                        const TextSpan(
                          text: '  সর্বশেষ',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF047857),
                          ),
                        ),
                    ],
                  ),
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF0F172A),
                    height: 1.45,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${created != null ? _dhakaDateTimeBn(created) : ''} • ${(size / 1024).toStringAsFixed(2)} KB',
                  style: const TextStyle(fontSize: 12, color: muted),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          OutlinedButton.icon(
            onPressed: _restoreLoading ? null : () => _handleCloudRestore(name),
            style: OutlinedButton.styleFrom(
              foregroundColor: const Color(0xFFB91C1C),
              backgroundColor: Colors.white,
              side: const BorderSide(color: Color(0xFFFECACA)),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(10),
              ),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              textStyle: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
              ),
            ),
            icon: const Icon(Icons.restore, size: 16),
            label: const Text('রিস্টোর'),
          ),
        ],
      ),
    );
  }

  // web: toLocaleString('bn-BD', Asia/Dhaka)-এর কাছাকাছি রূপ
  String _dhakaDateTimeBn(DateTime t) {
    final d = dhakaNow(t);
    final hour12 = d.hour % 12 == 0 ? 12 : d.hour % 12;
    final ampm = d.hour < 12 ? 'AM' : 'PM';
    String pad(int n) => n.toString().padLeft(2, '0');
    return bengaliDigits(
      '${d.day}/${d.month}/${d.year}, $hour12:${pad(d.minute)}:${pad(d.second)} $ampm',
    );
  }
}

class _SectionHeader extends StatelessWidget {
  final IconData icon;
  final Color iconBg;
  final Color iconColor;
  final String title;
  final String desc;
  final Widget? badge;
  const _SectionHeader({
    required this.icon,
    required this.iconBg,
    required this.iconColor,
    required this.title,
    required this.desc,
    this.badge,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: iconBg,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, size: 22, color: iconColor),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 16.5,
                        fontWeight: FontWeight.w700,
                        color: ink,
                      ),
                    ),
                    ?badge,
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  desc,
                  style: const TextStyle(
                    fontSize: 13,
                    color: muted,
                    height: 1.65,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _AdminBadge extends StatelessWidget {
  const _AdminBadge();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 2),
      decoration: BoxDecoration(
        color: const Color(0xFFFEF3C7),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: const Color(0xFFFDE68A)),
      ),
      child: const Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.admin_panel_settings_outlined,
            size: 13,
            color: Color(0xFF92400E),
          ),
          SizedBox(width: 4),
          Text(
            'শুধু অ্যাডমিন',
            style: TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: Color(0xFF92400E),
            ),
          ),
        ],
      ),
    );
  }
}

class _ToggleRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool checked;
  final bool pending;
  final bool dangerRow;
  final VoidCallback onToggle;
  const _ToggleRow({
    required this.icon,
    required this.label,
    required this.checked,
    required this.pending,
    this.dangerRow = false,
    required this.onToggle,
  });

  @override
  Widget build(BuildContext context) {
    final onColor = dangerRow ? danger : emerald;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: checked
            ? (dangerRow ? const Color(0xFFFEF2F2) : const Color(0xFFECFDF5))
            : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: checked
              ? (dangerRow ? const Color(0xFFFECACA) : const Color(0xFFA7F3D0))
              : const Color(0xFFE2E8F0),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: checked
                  ? (dangerRow
                        ? const Color(0xFFFEE2E2)
                        : const Color(0xFFD1FAE5))
                  : const Color(0xFFEEF2F6),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(
              icon,
              size: 20,
              color: checked ? onColor : const Color(0xFF94A3B8),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF1E293B),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  pending
                      ? 'সংরক্ষণ হচ্ছে...'
                      : checked
                      ? 'চালু আছে'
                      : 'বন্ধ আছে',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: checked ? onColor : const Color(0xFF94A3B8),
                  ),
                ),
              ],
            ),
          ),
          Switch(
            value: checked,
            onChanged: pending ? null : (_) => onToggle(),
            activeTrackColor: onColor,
            activeThumbColor: Colors.white,
          ),
        ],
      ),
    );
  }
}
