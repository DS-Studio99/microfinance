import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sm_brac_panel/features/cash_calculator.dart';
import 'package:sm_brac_panel/features/collections_screen.dart';
import 'package:sm_brac_panel/features/foundation.dart';
import 'package:sm_brac_panel/features/kisti_screen.dart';
import 'package:sm_brac_panel/features/members_screen.dart';
import 'package:sm_brac_panel/features/reports_screen.dart';
import 'package:sm_brac_panel/features/vo_screens.dart';
import 'package:sm_brac_panel/logic.dart';

AppData fakeData({String role = 'admin', String userId = 'u1'}) {
  final data = AppData()
    ..role = role
    ..userId = userId
    ..allowOwnEdit = true
    ..allowOwnDelete = true
    ..voGroups = [
      {
        'id': 1,
        'vo_number': 1,
        'vo_name': 'কেন্দ্র এক',
        'is_disabled': false,
        'collection_day': '১ম রবিবার',
        'next_kisti_date': null,
        'owner_id': 'u1',
      },
      {
        'id': 2,
        'vo_number': 2,
        'vo_name': null,
        'is_disabled': true,
        'collection_day': '২য় সোমবার',
        'next_kisti_date': null,
        'owner_id': 'u2',
      },
    ]
    ..members = [
      {
        'id': 1,
        'full_name': 'রহিমা বেগম',
        'member_number': '1',
        'phone_number': '01711111111',
        'vo_number': 1,
        'is_due': true,
        'is_late_payer': true,
        'is_confirmed': false,
        'is_called': false,
        'loan_amount': 50000,
        'extra_amount': 1500,
        'loan_payment_date': '2020-01-01',
        'loan_disbursement_date': '2019-12-01',
        'owner_id': 'u2',
      },
      {
        'id': 2,
        'full_name': 'করিমা খাতুন',
        'member_number': '2',
        'vo_number': 2,
        'is_due': true,
        'is_late_payer': false,
        'loan_amount': 30000,
        'extra_amount': 500,
        'owner_id': 'u1',
      },
    ];
  data.stats = computeStats(
      members: data.members, voGroups: data.voGroups, pendingLoanApps: []);
  return data;
}

Widget wrap(Widget child) => MaterialApp(
      theme: ThemeData(useMaterial3: true, scaffoldBackgroundColor: bg),
      home: Scaffold(body: child),
    );

Future<AppData?> noRefresh() async => null;

void main() {
  memberAvatarAddressTests();
  testWidgets('members screen renders card, toggles and add button',
      (tester) async {
    await tester.pumpWidget(
        wrap(MembersScreen(data: fakeData(), onRefresh: noRefresh)));
    await tester.pump();
    expect(find.text('সকল সদস্য'), findsWidgets);
    expect(find.text('রহিমা বেগম'), findsOneWidget);
    // disabled VO-র সদস্য বাদ
    expect(find.text('করিমা খাতুন'), findsNothing);
    expect(find.text('নতুন সদস্য'), findsOneWidget);
    expect(find.text('বকেয়া'), findsWidgets);
    expect(find.text('পরিশোধ'), findsOneWidget);
  });

  testWidgets('staff sees edit/delete menu only for own member',
      (tester) async {
    // রহিমা owner u2, staff u1 -> menu নেই
    await tester.pumpWidget(wrap(MembersScreen(
        data: fakeData(role: 'staff'), onRefresh: noRefresh)));
    await tester.pump();
    expect(find.byIcon(Icons.more_vert), findsNothing);
  });

  testWidgets('VO list renders groups incl disabled badge', (tester) async {
    await tester
        .pumpWidget(VoListScreen(data: fakeData(), onRefresh: noRefresh)
            .wrapForTest());
    await tester.pump();
    expect(find.text('ভিও তালিকা'), findsWidgets);
    expect(find.text('ডিসেবল'), findsOneWidget);
    expect(find.text('নতুন ভিও'), findsOneWidget);
  });

  testWidgets('kisti tabs render date and installment reports',
      (tester) async {
    tester.view.physicalSize = const Size(2400, 1400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    var tab = 0;
    await tester.pumpWidget(wrap(StatefulBuilder(
      builder: (context, setState) => KistiScreen(
        data: fakeData(),
        onRefresh: noRefresh,
        tab: tab,
        onTab: (i) => setState(() => tab = i),
      ),
    )));
    await tester.pump();
    expect(find.text('আজকের কিস্তি সংগ্রহ'), findsOneWidget);
    await tester.tap(find.text('১ম কিস্তি'));
    await tester.pump();
    expect(find.text('১ম কিস্তি রিপোর্ট'), findsOneWidget);
    await tester.tap(find.text('শেষ কিস্তি'));
    await tester.pump();
    expect(find.text('শেষ কিস্তি তালিকা'), findsOneWidget);
  });

  testWidgets('due, late and total reports render summaries',
      (tester) async {
    await tester.pumpWidget(
        DueReportScreen(data: fakeData(), onRefresh: noRefresh)
            .wrapForTest());
    await tester.pump();
    expect(find.text('বকেয়া সদস্য রিপোর্ট'), findsWidgets);
    expect(find.text('15+ দিন বকেয়া'), findsOneWidget);

    await tester.pumpWidget(
        LatePayersScreen(data: fakeData(), onRefresh: noRefresh)
            .wrapForTest());
    await tester.pump();
    expect(find.text('মোট বকেয়া পাওনা'), findsOneWidget);

    await tester.pumpWidget(
        TotalDueScreen(data: fakeData(), onRefresh: noRefresh)
            .wrapForTest());
    await tester.pump();
    expect(find.text('টোটাল বাকি পাওনা'), findsWidgets);
    expect(find.text('সর্বমোট বকেয়া পরিমাণ'), findsOneWidget);
  });

  testWidgets('cash calculator renders denominations and total', (
    tester,
  ) async {
    CashCalculator.savedCounts = null;
    await tester.pumpWidget(
      wrap(const SingleChildScrollView(child: CashCalculator())),
    );
    expect(find.text('টাকা ক্যালকুলেটর'), findsOneWidget);
    expect(find.text('১০০০ টাকা'), findsOneWidget);
    expect(find.text('৫ টাকা'), findsOneWidget);
    await tester.enterText(find.byType(TextField).first, '3');
    await tester.pump();
    expect(find.textContaining('৩,০০০'), findsWidgets);
    expect(find.textContaining('মোট নোট: ৩টি'), findsOneWidget);
  });

  testWidgets('collections screen renders banner without live db', (
    tester,
  ) async {
    await tester.pumpWidget(
      wrap(CollectionsScreen(data: fakeData(), onRefresh: noRefresh)),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    expect(find.text('পোস্টিং ও কালেকশন'), findsWidgets);
    expect(find.text('নতুন এন্ট্রি'), findsOneWidget);
  });
}

extension on Widget {
  Widget wrapForTest() => MaterialApp(
        theme: ThemeData(useMaterial3: true, scaffoldBackgroundColor: bg),
        home: this,
      );
}

void memberAvatarAddressTests() {
  testWidgets('avatar-এ সদস্য নম্বর, ঠিকানা পুরো wrap হয়', (tester) async {
    const longAddress =
        'গ্রাম: চরপাড়া, ডাকঘর: বড়বাজার, উপজেলা: সদর, জেলা: কুমিল্লা, '
        'বাড়ি নং ১২৩, রোড নং ৪৫, ব্লক সি, হোল্ডিং নং ৬৭৮';
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SizedBox(
            width: 320,
            child: ReportMemberRow(
              member: const {
                'full_name': 'রহিমা বেগম',
                'member_number': '12345',
                'village': longAddress,
              },
              meta: [
                metaItem(
                  Icons.location_on_outlined,
                  longAddress,
                  wrapText: true,
                ),
              ],
            ),
          ),
        ),
      ),
    );
    expect(find.text('12345'), findsOneWidget);
    expect(find.text('র'), findsNothing);
    final addressText = tester.widget<Text>(find.text(longAddress));
    expect(addressText.maxLines, isNull);
    expect(addressText.overflow, isNull);
    expect(tester.takeException(), isNull);
  });
}
