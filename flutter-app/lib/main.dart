import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'features/books_screen.dart';
import 'features/cash_calculator.dart';
import 'features/collections_screen.dart';
import 'features/foundation.dart';
import 'features/loans_screen.dart';
import 'features/notes_screen.dart';
import 'features/kisti_screen.dart';
import 'features/members_screen.dart';
import 'backup.dart';
import 'features/reports_screen.dart';
import 'features/settings_screen.dart';
import 'features/vo_screens.dart';
import 'logic.dart';

// Build-এর সময় --dart-define দিয়ে আসে (anon key public client key, RLS সুরক্ষা দেয়)
const _supabaseUrl = String.fromEnvironment('SUPABASE_URL');
const _supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');


/// Startup-এ কোনো সমস্যা হলে এখানে থাকবে; অ্যাপ auto-close না হয়ে
/// বাংলা error screen দেখাবে (screenshot নিয়ে জানানো যাবে)।
String? _startupError;

Future<void> main() async {
  runZonedGuarded(() async {
    WidgetsFlutterBinding.ensureInitialized();

    FlutterError.onError = (details) {
      FlutterError.presentError(details);
    };
    ErrorWidget.builder = (details) => Material(
          color: bg,
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text(
                'দুঃখিত, একটি সমস্যা হয়েছে।\n\n${details.exceptionAsString()}',
                textAlign: TextAlign.center,
                style: const TextStyle(color: ink, fontSize: 14),
              ),
            ),
          ),
        );

    SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
    ));

    try {
      if (_supabaseUrl.isEmpty || _supabaseAnonKey.isEmpty) {
        _startupError = 'সার্ভার কনফিগারেশন পাওয়া যায়নি (build config missing)।';
      } else {
        await Supabase.initialize(
            url: _supabaseUrl, anonKey: _supabaseAnonKey);
      }
    } catch (e) {
      _startupError = 'সার্ভারে সংযোগ শুরু করা যায়নি।\n\n$e';
    }

    // যাই হোক, runApp সবসময় চলবে — নীরব auto-close হবে না
    runApp(const SmBracApp());
  }, (error, stack) {
    // Zone-এর বাইরে ধরা না পড়া error-ও যেন অ্যাপ বন্ধ না করে
    _startupError ??= 'অপ্রত্যাশিত সমস্যা হয়েছে।\n\n$error';
    try {
      runApp(const SmBracApp());
    } catch (_) {
      // ইতিমধ্যে runApp হয়ে থাকলে কিছু করার নেই
    }
  });
}

/// Startup ব্যর্থ হলে দেখানো বাংলা error screen।
class StartupErrorScreen extends StatelessWidget {
  final String message;
  const StartupErrorScreen({super.key, required this.message});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: navy,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Emblem(size: 84),
                const SizedBox(height: 20),
                const Text(
                  'অ্যাপ চালু হতে সমস্যা হয়েছে',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 20,
                      fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 12),
                const Text(
                  'নিচের লেখাটির screenshot নিয়ে পাঠালে সমস্যাটি ঠিক করা যাবে।',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Color(0xB3FFFFFF), fontSize: 13.5),
                ),
                const SizedBox(height: 18),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(16),
                    border:
                        Border.all(color: Colors.white.withValues(alpha: 0.16)),
                  ),
                  child: SelectableText(
                    message,
                    style: const TextStyle(
                        color: Color(0xFFFCA5A5), fontSize: 13, height: 1.45),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class SmBracApp extends StatelessWidget {
  const SmBracApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'SM BRAC PANEL',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: bg,
        colorScheme: ColorScheme.fromSeed(
          seedColor: emerald,
          primary: emerald,
          surface: Colors.white,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: navy,
          foregroundColor: Colors.white,
          elevation: 0,
        ),
      ),
      home: _startupError != null
          ? StartupErrorScreen(message: _startupError!)
          : const SplashScreen(),
    );
  }
}

// ── Splash ──────────────────────────────────────────────────────────
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});
  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _anim;

  @override
  void initState() {
    super.initState();
    _anim = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 1400))
      ..forward();
    Timer(const Duration(milliseconds: 1700), _go);
  }

  void _go() {
    if (!mounted) return;
    final configured = _supabaseUrl.isNotEmpty && _supabaseAnonKey.isNotEmpty;
    final loggedIn = configured && db.auth.currentSession != null;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
          builder: (_) => loggedIn ? const HomeShell() : const LoginScreen()),
    );
  }

  @override
  void dispose() {
    _anim.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF081426), navy2, Color(0xFF0A3D3A)],
          ),
        ),
        child: Center(
          child: FadeTransition(
            opacity: CurvedAnimation(parent: _anim, curve: Curves.easeOut),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ScaleTransition(
                  scale: Tween(begin: 0.85, end: 1.0).animate(
                      CurvedAnimation(parent: _anim, curve: Curves.easeOutBack)),
                  child: const Emblem(size: 108),
                ),
                const SizedBox(height: 22),
                const Text(
                  'SM BRAC PANEL',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 26,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 3,
                  ),
                ),
                const SizedBox(height: 8),
                Container(width: 72, height: 2, color: gold),
                const SizedBox(height: 10),
                const Text(
                  'সদস্য · ঋণ · কিস্তি ব্যবস্থাপনা',
                  style: TextStyle(color: Color(0xB3FFFFFF), fontSize: 14),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// ── Login ───────────────────────────────────────────────────────────
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _busy = false;
  bool _showPass = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _login() async {
    final email = _email.text.trim();
    final pass = _password.text;
    if (email.isEmpty || pass.isEmpty) {
      setState(() => _error = 'ইমেইল ও পাসওয়ার্ড দিন');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await db.auth.signInWithPassword(email: email, password: pass);
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const HomeShell()));
    } on AuthException catch (e) {
      setState(() => _error = _bnAuthError(e.message));
    } catch (_) {
      setState(() => _error = 'সংযোগে সমস্যা হয়েছে, আবার চেষ্টা করুন');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  String _bnAuthError(String msg) {
    final m = msg.toLowerCase();
    if (m.contains('invalid login credentials')) {
      return 'ইমেইল বা পাসওয়ার্ড সঠিক নয়';
    }
    if (m.contains('email not confirmed')) return 'ইমেইল নিশ্চিত করা হয়নি';
    if (m.contains('rate limit') || m.contains('too many')) {
      return 'অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পর আবার চেষ্টা করুন';
    }
    return 'লগইন ব্যর্থ হয়েছে, আবার চেষ্টা করুন';
  }

  InputDecoration _dec(String hint, IconData icon, {Widget? suffix}) {
    return InputDecoration(
      hintText: hint,
      prefixIcon: Icon(icon, color: muted, size: 21),
      suffixIcon: suffix,
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: borderColor)),
      enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: borderColor)),
      focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: emerald, width: 1.6)),
    );
  }

  @override
  Widget build(BuildContext context) {
    // Login root পেজ: back দিলে সরাসরি বন্ধ নয়, confirm dialog আসবে
    return RootBackScope(
      child: Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF081426), navy2, Color(0xFF0A3D3A)],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Emblem(size: 76),
                    const SizedBox(height: 14),
                    const Text('SM BRAC PANEL',
                        style: TextStyle(
                            color: Colors.white,
                            fontSize: 21,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 2.5)),
                    const SizedBox(height: 4),
                    const Text('সদস্য · ঋণ · কিস্তি ব্যবস্থাপনা',
                        style:
                            TextStyle(color: Color(0xB3FFFFFF), fontSize: 13)),
                    const SizedBox(height: 24),
                    Container(
                      padding: const EdgeInsets.fromLTRB(22, 24, 22, 22),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: const [
                          BoxShadow(
                              color: Color(0x40000000),
                              blurRadius: 30,
                              offset: Offset(0, 14))
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text('অ্যাডমিন অ্যাকাউন্ট',
                              style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: emerald)),
                          const SizedBox(height: 4),
                          const Text('লগইন করুন',
                              style: TextStyle(
                                  fontSize: 24,
                                  fontWeight: FontWeight.w800,
                                  color: ink)),
                          const SizedBox(height: 18),
                          const Text('ইমেইল',
                              style: TextStyle(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w600,
                                  color: ink)),
                          const SizedBox(height: 7),
                          TextField(
                            controller: _email,
                            keyboardType: TextInputType.emailAddress,
                            autocorrect: false,
                            decoration:
                                _dec('আপনার ইমেইল লিখুন', Icons.mail_outline),
                          ),
                          const SizedBox(height: 14),
                          const Text('পাসওয়ার্ড',
                              style: TextStyle(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w600,
                                  color: ink)),
                          const SizedBox(height: 7),
                          TextField(
                            controller: _password,
                            obscureText: !_showPass,
                            onSubmitted: (_) => _login(),
                            decoration: _dec('পাসওয়ার্ড লিখুন', Icons.lock_outline,
                                suffix: IconButton(
                                  icon: Icon(
                                      _showPass
                                          ? Icons.visibility_off_outlined
                                          : Icons.visibility_outlined,
                                      color: muted,
                                      size: 21),
                                  onPressed: () =>
                                      setState(() => _showPass = !_showPass),
                                )),
                          ),
                          if (_error != null) ...[
                            const SizedBox(height: 12),
                            Container(
                              padding: const EdgeInsets.all(11),
                              decoration: BoxDecoration(
                                color: const Color(0xFFFEF2F2),
                                borderRadius: BorderRadius.circular(12),
                                border:
                                    Border.all(color: const Color(0xFFFECACA)),
                              ),
                              child: Row(children: [
                                const Icon(Icons.error_outline,
                                    color: Color(0xFFDC2626), size: 18),
                                const SizedBox(width: 8),
                                Expanded(
                                    child: Text(_error!,
                                        style: const TextStyle(
                                            color: Color(0xFFB91C1C),
                                            fontSize: 13))),
                              ]),
                            ),
                          ],
                          const SizedBox(height: 18),
                          SizedBox(
                            height: 52,
                            child: FilledButton(
                              onPressed: _busy ? null : _login,
                              style: FilledButton.styleFrom(
                                backgroundColor: emerald,
                                shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(14)),
                              ),
                              child: _busy
                                  ? const SizedBox(
                                      width: 22,
                                      height: 22,
                                      child: CircularProgressIndicator(
                                          color: Colors.white, strokeWidth: 2.5))
                                  : const Text('লগইন',
                                      style: TextStyle(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w700)),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    const Text('© SM BRAC PANEL',
                        style:
                            TextStyle(color: Color(0x80FFFFFF), fontSize: 11.5)),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
      ),
    );
  }
}

// ── Home shell ──────────────────────────────────────────────────────
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0;
  int _kistiTab = 0;
  AppData? _data;
  bool _loading = true;
  String? _error;
  final Set<int> _visitedTabs = {0};
  String? _autoBackupStartedFor;
  final _scaffoldKey = GlobalKey<ScaffoldState>();

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<AppData?> _load() async {
    try {
      final d = await fetchAppData();
      if (!mounted) return d;
      setState(() {
        _data = d;
        _loading = false;
        _error = null;
      });
      // Auto-backup: session/auth শেষ হওয়ার পর, শুধু admin login-এ,
      // দিনে একবার (App.jsx-এর মতো)। ব্যর্থতা নীরব, startup আটকায় না।
      if (d.role == 'admin' &&
          d.userId != null &&
          _autoBackupStartedFor != d.userId) {
        _autoBackupStartedFor = d.userId;
        unawaited(runAutoBackupRoutine());
      }
      return d;
    } catch (_) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = 'তথ্য লোড করতে ব্যর্থ হয়েছে';
        });
      }
      return null;
    }
  }

  Future<AppData?> _refresh() => _load();

  void _goTab(int tab) => setState(() {
        _tab = tab;
        _visitedTabs.add(tab);
      });

  void _goKisti(int kistiTab) => setState(() {
        _tab = 2;
        _visitedTabs.add(2);
        _kistiTab = kistiTab;
      });

  void _pushReport(Widget screen) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => screen));
  }

  void _openVoList() {
    final data = _data;
    if (data == null) return;
    _pushReport(VoListScreen(data: data, onRefresh: _refresh));
  }

  void _openDue() {
    final data = _data;
    if (data == null) return;
    _pushReport(DueReportScreen(data: data, onRefresh: _refresh));
  }

  void _openLate() {
    final data = _data;
    if (data == null) return;
    _pushReport(LatePayersScreen(data: data, onRefresh: _refresh));
  }

  void _openTotalDue() {
    final data = _data;
    if (data == null) return;
    _pushReport(TotalDueScreen(data: data, onRefresh: _refresh));
  }

  void _openCollections() {
    final data = _data;
    if (data == null) return;
    _pushReport(CollectionsScreen(data: data, onRefresh: _refresh));
  }

  void _openLoans() {
    final data = _data;
    if (data == null) return;
    _pushReport(LoansScreen(data: data, onRefresh: _refresh));
  }

  void _openBooks() {
    final data = _data;
    if (data == null) return;
    _pushReport(BooksScreen(data: data, onRefresh: _refresh));
  }

  void _openNotes() {
    final data = _data;
    if (data == null) return;
    _pushReport(NotesScreen(data: data, onRefresh: _refresh));
  }

  void _openUnwrittenKhata() {
    final data = _data;
    if (data == null) return;
    _pushReport(UnwrittenKhataScreen(data: data, onRefresh: _refresh));
  }

  void _openSettings() {
    final data = _data;
    if (data == null) return;
    _pushReport(SettingsScreen(data: data, onRefresh: _refresh));
  }

  void _openCashCalculator() {
    _pushReport(const CashCalculatorScreen());
  }

  Future<void> _logout() async {
    await db.auth.signOut();
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final titles = ['ড্যাশবোর্ড', 'সকল সদস্য', 'কিস্তি'];
    // Back আচরণ: drawer খোলা থাকলে আগে drawer বন্ধ, অন্য tab-এ
    // থাকলে Dashboard-এ ফেরা, Dashboard-এ থাকলে বন্ধের confirm।
    // Pushed page/dialog/form খোলা থাকলে back-এ সেগুলোই আগে বন্ধ হয়।
    return RootBackScope(
      onBackHandled: () {
        final scaffold = _scaffoldKey.currentState;
        if (scaffold?.isDrawerOpen ?? false) {
          scaffold?.closeDrawer();
          return true;
        }
        if (_tab != 0) {
          _goTab(0);
          return true;
        }
        return false;
      },
      child: Scaffold(
      key: _scaffoldKey,
      appBar: AppBar(
        titleSpacing: 4,
        title: Row(children: [
          const Emblem(size: 34),
          const SizedBox(width: 10),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(titles[_tab],
                  style: const TextStyle(
                      fontSize: 17, fontWeight: FontWeight.w800)),
              const Text('SM BRAC PANEL',
                  style: TextStyle(
                      fontSize: 10,
                      letterSpacing: 1.6,
                      color: Color(0xFF9FB6CC))),
            ],
          ),
        ]),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            tooltip: 'রিফ্রেশ',
            onPressed: _loading ? null : _refresh,
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(2),
          child: Container(height: 2, color: gold.withValues(alpha: 0.8)),
        ),
      ),
      drawer: _buildDrawer(context),
      body: _body(),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) {
          // 'আরো' drawer খোলে (কালেকশন/লোন/বই/নোট/খাতা/ক্যালকুলেটর)
          if (i == 3) {
            _scaffoldKey.currentState?.openDrawer();
          } else {
            _goTab(i);
          }
        },
        backgroundColor: Colors.white,
        indicatorColor: emerald.withValues(alpha: 0.14),
        destinations: const [
          NavigationDestination(
              icon: Icon(Icons.dashboard_outlined),
              selectedIcon: Icon(Icons.dashboard, color: emerald),
              label: 'ড্যাশবোর্ড'),
          NavigationDestination(
              icon: Icon(Icons.people_outline),
              selectedIcon: Icon(Icons.people, color: emerald),
              label: 'সদস্য'),
          NavigationDestination(
              icon: Icon(Icons.event_note_outlined),
              selectedIcon: Icon(Icons.event_note, color: emerald),
              label: 'কিস্তি'),
          NavigationDestination(
              icon: Icon(Icons.more_horiz),
              selectedIcon: Icon(Icons.more_horiz, color: emerald),
              label: 'আরো'),
        ],
      ),
      ),
    );
  }

  Widget _body() {
    if (_loading && _data == null) {
      return const Center(child: CircularProgressIndicator(color: emerald));
    }
    if (_error != null && _data == null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.cloud_off_outlined, size: 48, color: muted),
            const SizedBox(height: 12),
            Text(_error!, style: const TextStyle(color: ink, fontSize: 15)),
            const SizedBox(height: 16),
            FilledButton(
                onPressed: () => _refresh(),
                style: FilledButton.styleFrom(backgroundColor: emerald),
                child: const Text('আবার চেষ্টা করুন')),
          ]),
        ),
      );
    }
    final data = _data!;
    // Tab প্রথমবার খুললেই তৈরি হয় (members auto-overdue তখনই চলবে)
    return IndexedStack(
      index: _tab,
      children: [
        DashboardScreen(
            data: data,
            onRefresh: _refresh,
            onMembers: () => _goTab(1),
            onKisti: _goKisti,
            onVoList: _openVoList,
            onDue: _openDue,
            onLate: _openLate,
            onTotalDue: _openTotalDue,
            onCollections: _openCollections,
            onLoans: _openLoans,
            onBooks: _openBooks,
            onNotes: _openNotes,
            onUnwrittenKhata: _openUnwrittenKhata),
        if (_visitedTabs.contains(1))
          MembersScreen(data: data, onRefresh: _refresh)
        else
          const SizedBox.shrink(),
        if (_visitedTabs.contains(2))
          KistiScreen(
              data: data,
              onRefresh: _refresh,
              tab: _kistiTab,
              onTab: (i) => setState(() => _kistiTab = i))
        else
          const SizedBox.shrink(),
      ],
    );
  }

  Widget _buildDrawer(BuildContext context) {
    final data = _data;
    final email = data?.email ?? db.auth.currentUser?.email ?? '';
    final role = data?.role;
    Widget item(IconData icon, String label, int? tab,
        {VoidCallback? action}) {
      final selected = tab != null && tab == _tab;
      return ListTile(
        leading: Icon(icon, color: selected ? emerald : const Color(0xFFC7D5E5)),
        title: Text(label,
            style: TextStyle(
                color: Colors.white,
                fontWeight: selected ? FontWeight.w800 : FontWeight.w600)),
        selected: selected,
        selectedTileColor: emerald.withValues(alpha: 0.16),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        onTap: () {
          Navigator.of(context).pop();
          if (action != null) {
            action();
          } else if (tab != null) {
            _goTab(tab);
          }
        },
      );
    }

    return Drawer(
      backgroundColor: navy,
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 22, 20, 16),
              child: Row(children: [
                const Emblem(size: 52),
                const SizedBox(width: 12),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('SM BRAC PANEL',
                          style: TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1.4)),
                      SizedBox(height: 2),
                      Text('সদস্য · ঋণ · কিস্তি ব্যবস্থাপনা',
                          style: TextStyle(
                              color: Color(0xFF9FB6CC), fontSize: 11.5)),
                    ],
                  ),
                ),
              ]),
            ),
            Container(height: 1, color: gold.withValues(alpha: 0.5)),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.all(12),
                children: [
                  const Padding(
                    padding: EdgeInsets.fromLTRB(12, 6, 12, 6),
                    child: Text('প্রধান মেনু',
                        style: TextStyle(
                            color: Color(0xFF7E93AB),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700)),
                  ),
                  item(Icons.dashboard_outlined, 'ড্যাশবোর্ড', 0),
                  item(Icons.people_outline, 'সকল সদস্য', 1),
                  item(Icons.event_note_outlined, 'কিস্তি', 2),
                  item(Icons.groups_outlined, 'ভিও তালিকা', null,
                      action: _openVoList),
                  const Padding(
                    padding: EdgeInsets.fromLTRB(12, 16, 12, 6),
                    child: Text('রিপোর্ট',
                        style: TextStyle(
                            color: Color(0xFF7E93AB),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700)),
                  ),
                  item(Icons.today_outlined, 'আজকের কিস্তি', null,
                      action: () => _goKisti(0)),
                  item(Icons.event_outlined, 'আগামীকালের কিস্তি', null,
                      action: () => _goKisti(1)),
                  item(Icons.event_available_outlined, '৭ দিন পরের কিস্তি',
                      null,
                      action: () => _goKisti(2)),
                  item(Icons.calendar_today_outlined, '১ম কিস্তি', null,
                      action: () => _goKisti(3)),
                  item(Icons.event_note_outlined, '২য় কিস্তি', null,
                      action: () => _goKisti(4)),
                  item(Icons.schedule_outlined, 'চলতি বছরের কিস্তি', null,
                      action: () => _goKisti(5)),
                  item(Icons.check_circle_outline, 'শেষ কিস্তি', null,
                      action: () => _goKisti(6)),
                  item(Icons.warning_amber_outlined, 'বকেয়া রিপোর্ট', null,
                      action: _openDue),
                  item(Icons.schedule_outlined, 'নিয়মিত লেটকারী', null,
                      action: _openLate),
                  item(Icons.payments_outlined, 'টোটাল বাকি পাওনা', null,
                      action: _openTotalDue),
                  const Padding(
                    padding: EdgeInsets.fromLTRB(12, 16, 12, 6),
                    child: Text('আরো',
                        style: TextStyle(
                            color: Color(0xFF7E93AB),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700)),
                  ),
                  item(Icons.pending_actions_outlined, 'কালেকশন', null,
                      action: _openCollections),
                  item(Icons.add_card_outlined, 'নতুন লোন', null,
                      action: _openLoans),
                  item(Icons.menu_book_outlined, 'বই সংগ্রহ', null,
                      action: _openBooks),
                  item(Icons.edit_note_outlined, 'জরুরী নোট', null,
                      action: _openNotes),
                  item(Icons.bookmark_add_outlined, 'বই লেখা হয়নি', null,
                      action: _openUnwrittenKhata),
                  item(Icons.calculate_outlined, 'টাকা ক্যালকুলেটর', null,
                      action: _openCashCalculator),
                  item(Icons.settings_outlined, 'সেটিংস ও ব্যাকআপ', null,
                      action: _openSettings),
                ],
              ),
            ),
            Container(
              margin: const EdgeInsets.all(12),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.06),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.white.withValues(alpha: 0.12)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(children: [
                    CircleAvatar(
                      radius: 19,
                      backgroundColor: emerald,
                      child: Text(
                          email.isNotEmpty ? email[0].toUpperCase() : '?',
                          style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w800)),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(email,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  color: Colors.white, fontSize: 13)),
                          const SizedBox(height: 3),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(
                              color: emerald.withValues(alpha: 0.22),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                                role == 'admin'
                                    ? 'অ্যাডমিন'
                                    : role == 'staff'
                                        ? 'স্টাফ'
                                        : 'ব্যবহারকারী',
                                style: const TextStyle(
                                    color: emeraldLight, fontSize: 10.5)),
                          ),
                        ],
                      ),
                    ),
                  ]),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: _logout,
                    icon: const Icon(Icons.logout, size: 18),
                    label: const Text('লগআউট'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFFFCA5A5),
                      side: BorderSide(
                          color: const Color(0xFFF87171).withValues(alpha: 0.5)),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12)),
                      padding: const EdgeInsets.symmetric(vertical: 12),
                    ),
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

// ── Shared UI ───────────────────────────────────────────────────────
class SectionHead extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? sub;
  const SectionHead(
      {super.key, required this.icon, required this.title, this.sub});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 20, bottom: 11),
      child: Row(children: [
        Container(
          width: 34,
          height: 34,
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [navy2, Color(0xFF123A6E)]),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, color: emeraldLight, size: 18),
        ),
        const SizedBox(width: 10),
        Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title,
              style: const TextStyle(
                  fontSize: 15.5, fontWeight: FontWeight.w800, color: ink)),
          if (sub != null)
            Text(sub!,
                style:
                    const TextStyle(fontSize: 11.5, color: Color(0xFF94A3B8))),
        ]),
        const SizedBox(width: 10),
        Expanded(
            child: Container(
                height: 1,
                decoration: const BoxDecoration(
                    gradient: LinearGradient(
                        colors: [Color(0x88D9C07A), borderColor])))),
      ]),
    );
  }
}

class StatCard extends StatelessWidget {
  final String title;
  final String value;
  final String? subInfo;
  final IconData icon;
  final Color color;
  final String badge;
  final VoidCallback? onTap;
  const StatCard({
    super.key,
    required this.title,
    required this.value,
    this.subInfo,
    required this.icon,
    required this.color,
    required this.badge,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: borderColor),
            boxShadow: const [
              BoxShadow(
                  color: Color(0x0F0D2B52),
                  blurRadius: 12,
                  offset: Offset(0, 2))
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
                            colors: [color, color.withValues(alpha: 0.4)]))),
                Padding(
                  padding: const EdgeInsets.fromLTRB(15, 13, 15, 13),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: color.withValues(alpha: 0.08),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                  color: color.withValues(alpha: 0.15)),
                            ),
                            child: Icon(icon, color: color, size: 21),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 9, vertical: 3),
                            decoration: BoxDecoration(
                              color: color.withValues(alpha: 0.07),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                  color: color.withValues(alpha: 0.18)),
                            ),
                            child: Text(badge,
                                style: TextStyle(
                                    color: color,
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 11),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.baseline,
                          textBaseline: TextBaseline.alphabetic,
                          children: [
                            Text(value,
                                style: const TextStyle(
                                    fontSize: 29,
                                    fontWeight: FontWeight.w800,
                                    color: ink,
                                    height: 1.05)),
                            if (subInfo != null) ...[
                              const SizedBox(width: 6),
                              Text(subInfo!,
                                  style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                      color: Color(0xFF94A3B8))),
                            ],
                          ],
                        ),
                      ),
                      const SizedBox(height: 5),
                      Row(children: [
                        Expanded(
                            child: Text(title,
                                style: const TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w600,
                                    color: Color(0xFF475569)))),
                        if (onTap != null)
                          Row(mainAxisSize: MainAxisSize.min, children: [
                            Text('দেখুন',
                                style: TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: color)),
                            Icon(Icons.arrow_forward, size: 13, color: color),
                          ]),
                      ]),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

Widget statGrid(List<Widget> cards) {
  return GridView.count(
    crossAxisCount: 2,
    shrinkWrap: true,
    physics: const NeverScrollableScrollPhysics(),
    mainAxisSpacing: 12,
    crossAxisSpacing: 12,
    childAspectRatio: 1.18,
    children: cards,
  );
}

// ── Dashboard ───────────────────────────────────────────────────────
class DashboardScreen extends StatelessWidget {
  final AppData data;
  final RefreshData onRefresh;
  final VoidCallback onMembers;
  final void Function(int) onKisti;
  final VoidCallback onVoList;
  final VoidCallback onDue;
  final VoidCallback onLate;
  final VoidCallback onTotalDue;
  final VoidCallback onCollections;
  final VoidCallback onLoans;
  final VoidCallback onBooks;
  final VoidCallback onNotes;
  final VoidCallback onUnwrittenKhata;
  const DashboardScreen({
    super.key,
    required this.data,
    required this.onRefresh,
    required this.onMembers,
    required this.onKisti,
    required this.onVoList,
    required this.onDue,
    required this.onLate,
    required this.onTotalDue,
    required this.onCollections,
    required this.onLoans,
    required this.onBooks,
    required this.onNotes,
    required this.onUnwrittenKhata,
  });

  @override
  Widget build(BuildContext context) {
    final s = data.stats;
    return RefreshIndicator(
      color: emerald,
      onRefresh: () async => onRefresh(),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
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
                    offset: Offset(0, 10))
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  const Emblem(size: 52),
                  const SizedBox(width: 13),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('${greetingDhaka()}!',
                            style: const TextStyle(
                                color: Colors.white,
                                fontSize: 21,
                                fontWeight: FontWeight.w800)),
                        const SizedBox(height: 2),
                        Text(bengaliDateLine(),
                            style: const TextStyle(
                                color: Color(0xB8FFFFFF), fontSize: 12.5)),
                      ],
                    ),
                  ),
                ]),
                const SizedBox(height: 16),
                Row(children: [
                  _chip('মোট সদস্য', s.totalMembers),
                  const SizedBox(width: 9),
                  _chip('মোট ভিও', s.totalVOs),
                  const SizedBox(width: 9),
                  _chip('আজকের কিস্তি', s.todayPayments),
                ]),
                const SizedBox(height: 14),
                Container(height: 2, color: gold.withValues(alpha: 0.85)),
              ],
            ),
          ),
          const SectionHead(
              icon: Icons.dashboard_outlined,
              title: 'পরিসংখ্যান সারাংশ',
              sub: 'রিয়েল-টাইম তথ্য'),
          statGrid([
            StatCard(
                title: 'মোট সদস্য সংখ্যা',
                value: '${s.totalMembers}',
                icon: Icons.people_outline,
                color: navy2,
                badge: 'সদস্য',
                onTap: onMembers),
            StatCard(
                title: 'মোট ভিও সংখ্যা',
                value: '${s.totalVOs}',
                icon: Icons.groups_outlined,
                color: emerald,
                badge: 'গ্রুপ',
                onTap: onVoList),
            StatCard(
                title: 'আজকের কিস্তি',
                value: '${s.todayPayments}',
                subInfo: '(নিশ্চিত: ${s.todayConfirmed})',
                icon: Icons.today_outlined,
                color: const Color(0xFFD97706),
                badge: 'আজ',
                onTap: () => onKisti(0)),
            StatCard(
                title: 'আগামীকালের কিস্তি',
                value: '${s.tomorrowPayments}',
                subInfo: '(নিশ্চিত: ${s.tomorrowConfirmed})',
                icon: Icons.event_outlined,
                color: const Color(0xFF0F766E),
                badge: 'আগামীকাল',
                onTap: () => onKisti(1)),
            StatCard(
                title: 'আগামী ৭ দিনের কিস্তি',
                value: '${s.nextWeekPayments}',
                subInfo: '(নিশ্চিত: ${s.nextWeekConfirmed})',
                icon: Icons.event_available_outlined,
                color: const Color(0xFF0369A1),
                badge: '৭ দিন পর',
                onTap: () => onKisti(2)),
            StatCard(
                title: 'মোট বকেয়া সদস্য',
                value: '${s.dueMembers}',
                icon: Icons.warning_amber_outlined,
                color: const Color(0xFFDC2626),
                badge: 'বকেয়া',
                onTap: onDue),
            StatCard(
                title: 'নিয়মিত লেটকারী',
                value: '${s.latePayers}',
                icon: Icons.schedule_outlined,
                color: const Color(0xFFB91C1C),
                badge: 'লেটকারী',
                onTap: onLate),
            StatCard(
                title: 'টোটাল বাকি পাওনা',
                value: formatMoney(s.totalDueAmount),
                icon: Icons.payments_outlined,
                color: const Color(0xFFBE123C),
                badge: 'পাওনা',
                onTap: onTotalDue),
          ]),
          const SectionHead(
              icon: Icons.date_range_outlined,
              title: 'ঋণ বিতরণ ও কিস্তি বিশ্লেষণ',
              sub: 'বিতরণের তারিখ অনুযায়ী'),
          statGrid([
            StatCard(
                title: '১ম কিস্তি',
                value: '${s.firstKistiCount}',
                subInfo: '(বিতরণের পর মাস)',
                icon: Icons.calendar_today_outlined,
                color: navy2,
                badge: '১ম কিস্তি',
                onTap: () => onKisti(3)),
            StatCard(
                title: '২য় কিস্তি',
                value: '${s.secondKistiCount}',
                subInfo: '(বিতরণের ২য় মাস)',
                icon: Icons.event_available_outlined,
                color: const Color(0xFF0369A1),
                badge: '২য় কিস্তি',
                onTap: () => onKisti(4)),
            StatCard(
                title: '${bengaliDigits(s.currentYear)} সালের কিস্তি',
                value: '${s.totalCurrentYearKistiCount}',
                subInfo: '(${s.currentYearKistiMembers} জন)',
                icon: Icons.schedule_outlined,
                color: const Color(0xFFD97706),
                badge: '${bengaliDigits(s.currentYear)} সাল',
                onTap: () => onKisti(5)),
            StatCard(
                title: 'শেষ কিস্তি',
                value: '${s.lastKistiCount}',
                subInfo: '(১২তম মাস)',
                icon: Icons.check_circle_outline,
                color: emerald,
                badge: 'শেষ কিস্তি',
                onTap: () => onKisti(6)),
          ]),
          const SectionHead(
              icon: Icons.account_balance_outlined,
              title: 'লোন ও সঞ্চয় প্রদান',
              sub: 'আজ ও আগামীকালের বিতরণ'),
          statGrid([
            StatCard(
                title: 'আজকের লোন (${s.todayLoanCount} জন)',
                value: formatMoney(s.todayLoanAmount),
                icon: Icons.payments_outlined,
                color: const Color(0xFF0369A1),
                badge: 'আজ'),
            StatCard(
                title: 'আজকের সঞ্চয়ফেরত (${s.todaySavingsCount} জন)',
                value: formatMoney(s.todaySavingsAmount),
                icon: Icons.savings_outlined,
                color: emerald,
                badge: 'আজ'),
            StatCard(
                title: 'আগামীকালের লোন (${s.tomorrowLoanCount} জন)',
                value: formatMoney(s.tomorrowLoanAmount),
                icon: Icons.payments_outlined,
                color: navy2,
                badge: 'আগামীকাল'),
            StatCard(
                title: 'আগামীকালের সঞ্চয়ফেরত (${s.tomorrowSavingsCount} জন)',
                value: formatMoney(s.tomorrowSavingsAmount),
                icon: Icons.savings_outlined,
                color: const Color(0xFF0F766E),
                badge: 'আগামীকাল'),
          ]),
          const SectionHead(
              icon: Icons.apps_outlined,
              title: 'লোন ও অন্যান্য',
              sub: 'আবেদন, বই ও নোট'),
          statGrid([
            StatCard(
                title: 'নতুন লোন আবেদন',
                value: '${s.totalLoanApplications}',
                icon: Icons.add_card_outlined,
                color: const Color(0xFF0369A1),
                badge: 'লোন',
                onTap: onLoans),
            StatCard(
                title: 'বই সংগ্রহ',
                value: '${s.runningBooks}',
                icon: Icons.menu_book_outlined,
                color: const Color(0xFF0E7490),
                badge: 'রানিং সদস্য',
                onTap: onBooks),
            StatCard(
                title: 'জরুরী নোট',
                value: '${s.totalNotes}',
                icon: Icons.edit_note_outlined,
                color: const Color(0xFFD97706),
                badge: 'নোট',
                onTap: onNotes),
            StatCard(
                title: 'বই লেখা হয়নি',
                value: '${s.unwrittenKhata}',
                icon: Icons.menu_book_outlined,
                color: const Color(0xFFC2410C),
                badge: 'বই বাকি',
                onTap: onUnwrittenKhata),
            StatCard(
                title: 'পেন্ডিং কালেকশন',
                value: '${s.pendingCollections}',
                icon: Icons.pending_actions_outlined,
                color: const Color(0xFF475569),
                badge: 'পোস্টিং বাকি',
                onTap: onCollections),
          ]),
          if (s.todayPayments > 0) ...[
            const SizedBox(height: 18),
            _alert(
              icon: Icons.today_outlined,
              color: const Color(0xFFD97706),
              bg: const Color(0xFFFFFBEB),
              border: const Color(0xFFFDE68A),
              title: 'আজ ${s.todayPayments} জন সদস্যের কিস্তির তারিখ',
              sub: 'সদস্যদের সাথে যোগাযোগ করুন',
              onTap: () => onKisti(0),
            ),
          ],
          if (s.dueMembers > 0) ...[
            const SizedBox(height: 10),
            _alert(
              icon: Icons.warning_amber_outlined,
              color: const Color(0xFFDC2626),
              bg: const Color(0xFFFFF5F5),
              border: const Color(0xFFFECACA),
              title: '${s.dueMembers} জন সদস্যের বকেয়া রয়েছে',
              sub: 'দ্রুত ব্যবস্থা নিন',
              onTap: onDue,
            ),
          ],
          if (s.dueMembers == 0 && s.todayPayments == 0) ...[
            const SizedBox(height: 18),
            _alert(
              icon: Icons.check_circle_outline,
              color: emerald,
              bg: const Color(0xFFF0FDF4),
              border: const Color(0xFFBBF7D0),
              title: 'সব কিছু ঠিকঠাক আছে',
              sub: 'কোনো বকেয়া বা কিস্তি নেই',
            ),
          ],
          const SectionHead(
              icon: Icons.calculate_outlined,
              title: 'টাকা ক্যালকুলেটর',
              sub: 'নোট গুনে মোট হিসাব'),
          const CashCalculator(),
          const SizedBox(height: 24),
          const Center(
            child: Text(
              'SM Brac Panel সদস্য ব্যবস্থাপনা সিস্টেম — সকল তথ্য সুরক্ষিত',
              style: TextStyle(fontSize: 11.5, color: Color(0xFF94A3B8)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _chip(String label, int value) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Colors.white.withValues(alpha: 0.14)),
        ),
        child: Column(children: [
          Text('$value',
              style: const TextStyle(
                  color: Colors.white,
                  fontSize: 21,
                  fontWeight: FontWeight.w800)),
          const SizedBox(height: 2),
          Text(label,
              style:
                  const TextStyle(color: Color(0xADFFFFFF), fontSize: 10.5)),
        ]),
      ),
    );
  }

  Widget _alert({
    required IconData icon,
    required Color color,
    required Color bg,
    required Color border,
    required String title,
    required String sub,
    VoidCallback? onTap,
  }) {
    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: border, width: 1.4),
          ),
          child: Row(children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                  color: color, borderRadius: BorderRadius.circular(12)),
              child: Icon(icon, color: Colors.white, size: 21),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title,
                        style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 13.5,
                            color: ink)),
                    Text(sub,
                        style: const TextStyle(fontSize: 12, color: muted)),
                  ]),
            ),
            if (onTap != null)
              const Icon(Icons.arrow_forward, size: 16, color: muted),
          ]),
        ),
      ),
    );
  }
}

