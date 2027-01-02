import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sm_brac_panel/features/foundation.dart';

Widget app(Widget home) => MaterialApp(
  theme: ThemeData(useMaterial3: true, scaffoldBackgroundColor: bg),
  home: home,
);

void main() {
  testWidgets('dashboard back shows exit confirm; না keeps app open', (
    tester,
  ) async {
    var exits = 0;
    await tester.pumpWidget(
      app(
        RootBackScope(
          onExitConfirmed: () async => exits++,
          child: const Scaffold(body: Center(child: Text('ড্যাশবোর্ড পেজ'))),
        ),
      ),
    );

    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();

    expect(find.text('অ্যাপ বন্ধ করবেন?'), findsOneWidget);
    expect(find.text('আপনি কি অ্যাপ থেকে বের হতে চান?'), findsOneWidget);
    expect(find.text('না'), findsOneWidget);
    expect(find.text('হ্যাঁ, বন্ধ করুন'), findsOneWidget);

    await tester.tap(find.text('না'));
    await tester.pumpAndSettle();

    expect(find.text('অ্যাপ বন্ধ করবেন?'), findsNothing);
    expect(find.text('ড্যাশবোর্ড পেজ'), findsOneWidget);
    expect(exits, 0);
  });

  testWidgets('হ্যাঁ, বন্ধ করুন exits only after confirm', (tester) async {
    var exits = 0;
    await tester.pumpWidget(
      app(
        RootBackScope(
          onExitConfirmed: () async => exits++,
          child: const Scaffold(body: Center(child: Text('লগইন পেজ'))),
        ),
      ),
    );

    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(exits, 0);

    await tester.tap(find.text('হ্যাঁ, বন্ধ করুন'));
    await tester.pumpAndSettle();
    expect(exits, 1);
  });

  testWidgets('inner tab back is handled (dashboard) without confirm', (
    tester,
  ) async {
    var tab = 1;
    var exits = 0;
    await tester.pumpWidget(
      app(
        StatefulBuilder(
          builder: (context, setState) => RootBackScope(
            onBackHandled: () {
              if (tab != 0) {
                setState(() => tab = 0);
                return true;
              }
              return false;
            },
            onExitConfirmed: () async => exits++,
            child: Scaffold(
              body: Center(child: Text(tab == 0 ? 'ড্যাশবোর্ড' : 'সদস্য')),
            ),
          ),
        ),
      ),
    );
    expect(find.text('সদস্য'), findsOneWidget);

    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();

    expect(find.text('ড্যাশবোর্ড'), findsOneWidget);
    expect(find.text('অ্যাপ বন্ধ করবেন?'), findsNothing);
    expect(exits, 0);
  });

  testWidgets('drawer open: back closes drawer first, no confirm', (
    tester,
  ) async {
    final scaffoldKey = GlobalKey<ScaffoldState>();
    var exits = 0;
    await tester.pumpWidget(
      app(
        RootBackScope(
          onBackHandled: () {
            final scaffold = scaffoldKey.currentState;
            if (scaffold?.isDrawerOpen ?? false) {
              scaffold?.closeDrawer();
              return true;
            }
            return false;
          },
          onExitConfirmed: () async => exits++,
          child: Scaffold(
            key: scaffoldKey,
            drawer: const Drawer(child: Center(child: Text('মেনু'))),
            body: const Center(child: Text('ড্যাশবোর্ড পেজ')),
          ),
        ),
      ),
    );

    scaffoldKey.currentState!.openDrawer();
    await tester.pumpAndSettle();
    expect(find.text('মেনু'), findsOneWidget);

    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();

    expect(find.text('মেনু'), findsNothing);
    expect(find.text('অ্যাপ বন্ধ করবেন?'), findsNothing);
    expect(exits, 0);
  });

  testWidgets('pushed page back pops to root without exit confirm', (
    tester,
  ) async {
    var exits = 0;
    await tester.pumpWidget(
      app(
        RootBackScope(
          onExitConfirmed: () async => exits++,
          child: Scaffold(
            body: Builder(
              builder: (context) => Center(
                child: FilledButton(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => const Scaffold(
                        body: Center(child: Text('ভিতরের পেজ')),
                      ),
                    ),
                  ),
                  child: const Text('খুলুন'),
                ),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('খুলুন'));
    await tester.pumpAndSettle();
    expect(find.text('ভিতরের পেজ'), findsOneWidget);

    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();

    expect(find.text('ভিতরের পেজ'), findsNothing);
    expect(find.text('খুলুন'), findsOneWidget);
    expect(find.text('অ্যাপ বন্ধ করবেন?'), findsNothing);
    expect(exits, 0);
  });

  testWidgets('dialog open: back closes dialog first, no exit confirm', (
    tester,
  ) async {
    var exits = 0;
    await tester.pumpWidget(
      app(
        RootBackScope(
          onExitConfirmed: () async => exits++,
          child: Scaffold(
            body: Builder(
              builder: (context) => Center(
                child: FilledButton(
                  onPressed: () => showDialog<void>(
                    context: context,
                    builder: (_) => const AlertDialog(
                      title: Text('ফর্ম'),
                      content: Text('কিছু লিখুন'),
                    ),
                  ),
                  child: const Text('ফর্ম খুলুন'),
                ),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('ফর্ম খুলুন'));
    await tester.pumpAndSettle();
    expect(find.text('ফর্ম'), findsOneWidget);

    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();

    expect(find.text('ফর্ম'), findsNothing);
    expect(find.text('অ্যাপ বন্ধ করবেন?'), findsNothing);
    expect(exits, 0);
  });
}
