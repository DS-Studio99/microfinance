import 'package:flutter_test/flutter_test.dart';
import 'package:sm_brac_panel/logic.dart';

void main() {
  // 2027-01-02 12:00 Dhaka = 06:00 UTC
  final base = DateTime.utc(2027, 1, 2, 6);

  group('Dhaka date', () {
    test('midnight-6am boundary stays Dhaka date', () {
      // 2027-01-01 18:30 UTC = 2027-01-02 00:30 Dhaka
      expect(todayDhaka(DateTime.utc(2027, 1, 1, 18, 30)), '2027-01-02');
      // 2027-01-01 17:59 UTC = 2027-01-01 23:59 Dhaka
      expect(todayDhaka(DateTime.utc(2027, 1, 1, 17, 59)), '2027-01-01');
    });
    test('plus days across month/year/leap', () {
      expect(dhakaDatePlusDays(1, DateTime.utc(2026, 12, 31, 6)),
          '2027-01-01');
      expect(dhakaDatePlusDays(1, DateTime.utc(2028, 2, 28, 6)), '2028-02-29');
      expect(dhakaDatePlusDays(7, base), '2027-01-09');
    });
    test('bengali digits + money grouping', () {
      expect(bengaliDigits(2027), '২০২৭');
      expect(formatMoney(123456), '১,২৩,৪৫৬ ৳');
      expect(formatMoney(0), '—');
    });
  });

  group('kisti logic', () {
    test('addMonths clamps month end', () {
      expect(addMonthsToDate(DateTime.utc(2027, 1, 31), 1), '2027-02-28');
      expect(addMonthsToDate(DateTime.utc(2028, 1, 31), 1), '2028-02-29');
    });
    test('parse disbursement formats', () {
      expect(parseDisbursementDate('2026-12-05'), DateTime.utc(2026, 12, 5));
      expect(parseDisbursementDate('05-12-2026'), DateTime.utc(2026, 12, 5));
      expect(parseDisbursementDate('05/12/2026'), DateTime.utc(2026, 12, 5));
      expect(parseDisbursementDate(''), isNull);
      expect(parseDisbursementDate(null), isNull);
    });
    test('date selector today/tomorrow/7day, paid excluded upstream', () {
      final data = <DbRow>[
        {'id': 1, 'loan_payment_date': '2027-01-02'},
        {'id': 2, 'expected_payment_date': '2027-01-02'},
        {'id': 3, 'loan_payment_date': '2027-01-03'},
        {'id': 4, 'loan_payment_date': '2027-01-09'},
        {'id': 5, 'loan_payment_date': '2027-01-04'},
      ];
      expect(selectDateKistiMembers(data, 0, base).length, 2);
      expect(selectDateKistiMembers(data, 1, base).length, 1);
      expect(selectDateKistiMembers(data, 7, base).length, 1);
    });
    test('installment selector excludes paid-this-month and cleared', () {
      final data = <DbRow>[
        // disbursed Dec 2026 -> 1st kisti Jan 2027, unpaid
        {'id': 1, 'loan_disbursement_date': '2026-12-10'},
        // paid this month
        {
          'id': 2,
          'loan_disbursement_date': '2026-12-10',
          'last_paid_date': '2027-01-02'
        },
        // cleared
        {
          'id': 3,
          'loan_disbursement_date': '2026-12-10',
          'loan_cleared_date': '2027-01-01'
        },
        // disbursed Nov -> 1st kisti Dec, not current month
        {'id': 4, 'loan_disbursement_date': '2026-11-10'},
      ];
      final first = selectInstallmentKistiMembers(data, 1, base);
      expect(first.map((m) => m['id']), [1]);
      final second = selectInstallmentKistiMembers(data, 2, base);
      expect(second.map((m) => m['id']), [4]);
    });
    test('current year excludes prior-year loans', () {
      final data = <DbRow>[
        // disbursed Jan 2027, kisti Feb.. not yet due in Jan -> 0
        {'id': 1, 'loan_disbursement_date': '2027-01-01'},
        // prior year loan excluded even if unpaid
        {'id': 2, 'loan_disbursement_date': '2026-06-01'},
      ];
      final r = selectCurrentYearKisti(data, base);
      expect(r.members, isEmpty);
      expect(r.totalCount, 0);
    });
  });

  group('dashboard stats parity', () {
    test('disabled VO excluded, due/late/receivables counted', () {
      final members = <DbRow>[
        {
          'id': 1,
          'vo_number': 1,
          'is_due': true,
          'is_late_payer': true,
          'extra_amount': 500,
          'loan_payment_date': '2027-01-02',
          'is_confirmed': true,
        },
        {'id': 2, 'vo_number': 2, 'is_due': true, 'extra_amount': 999},
        {
          'id': 3,
          'vo_number': 1,
          'loan_payment_date': '2027-01-02',
          'loan_cleared_date': '2026-12-01',
        },
      ];
      final vos = <DbRow>[
        {'vo_number': 1, 'is_disabled': false},
        {'vo_number': 2, 'is_disabled': true},
      ];
      final s = computeStats(
          members: members, voGroups: vos, pendingLoanApps: [], base: base);
      expect(s.totalMembers, 2);
      expect(s.totalVOs, 1);
      expect(s.todayPayments, 1); // cleared excluded
      expect(s.todayConfirmed, 1);
      expect(s.dueMembers, 1);
      expect(s.latePayers, 1);
      expect(s.totalDueAmount, 500);
    });
    test('loan/savings disbursement split today/tomorrow', () {
      final apps = <DbRow>[
        {
          'disbursement_date': '2027-01-02',
          'application_type': 'loan',
          'loan_amount': 50000
        },
        {
          'disbursement_date': '2027-01-02',
          'application_type': 'savings',
          'loan_amount': 3000
        },
        {
          'disbursement_date': '2027-01-03',
          'application_type': 'loan',
          'loan_amount': 20000
        },
      ];
      final s = computeStats(
          members: [], voGroups: [], pendingLoanApps: apps, base: base);
      expect(s.todayLoanCount, 1);
      expect(s.todayLoanAmount, 50000);
      expect(s.todaySavingsAmount, 3000);
      expect(s.tomorrowLoanAmount, 20000);
      expect(s.totalLoanApplications, 3);
    });
  });

  group('Phase A ownership gating', () {
    final own = {'owner_id': 'u1'};
    final other = {'owner_id': 'u2'};
    test('admin exempt for any row', () {
      expect(
          canEditRow(
              role: 'admin', userId: 'u9', allowOwnEdit: false, row: other),
          isTrue);
      expect(
          canDeleteRow(
              role: 'admin', userId: null, allowOwnDelete: false, row: other),
          isTrue);
    });
    test('staff own row only, subject to toggles', () {
      expect(
          canEditRow(
              role: 'staff', userId: 'u1', allowOwnEdit: true, row: own),
          isTrue);
      expect(
          canEditRow(
              role: 'staff', userId: 'u1', allowOwnEdit: false, row: own),
          isFalse);
      expect(
          canEditRow(
              role: 'staff', userId: 'u1', allowOwnEdit: true, row: other),
          isFalse);
      expect(
          canDeleteRow(
              role: 'staff', userId: 'u1', allowOwnDelete: true, row: own),
          isTrue);
      expect(
          canDeleteRow(
              role: null, userId: null, allowOwnDelete: true, row: own),
          isFalse);
    });
  });

  group('Phase A member form + actions', () {
    test('validation: name and VO required', () {
      expect(validateMemberForm({'full_name': '  ', 'vo_number': ''}),
          {'full_name': 'পূর্ণ নাম আবশ্যক', 'vo_number': 'ভিও নম্বর আবশ্যক'});
      expect(validateMemberForm({'full_name': 'রহিমা', 'vo_number': '3'}),
          isEmpty);
    });
    test('payload: empty number/date/note become null, strings kept', () {
      final p = memberFormPayload({
        'full_name': 'রহিমা',
        'father_name': '',
        'member_number': '',
        'village': 'গ্রাম',
        'phone_number': '01700000000',
        'phone_number_2': '',
        'phone_number_3': '',
        'vo_number': '3',
        'loan_amount': '50000',
        'extra_amount': '',
        'loan_payment_date': '',
        'loan_disbursement_date': '2027-01-01',
        'expected_payment_date': '',
        'extra_amount_date': '',
        'extra_amount_note': '',
        'is_due': true,
        'is_called': false,
        'is_late_payer': false,
      });
      expect(p['member_number'], isNull);
      expect(p['father_name'], '');
      expect(p['vo_number'], 3);
      expect(p['loan_amount'], 50000);
      expect(p['extra_amount'], isNull);
      expect(p['loan_payment_date'], isNull);
      expect(p['loan_disbursement_date'], '2027-01-01');
      expect(p['extra_amount_note'], isNull);
      expect(p['is_due'], isTrue);
      expect(p.containsKey('owner_id'), isFalse);
    });
    test('quick update toast labels match web', () {
      expect(quickUpdateToast('is_called', true),
          'কল করা হয়েছে হিসেবে চিহ্নিত করা হয়েছে');
      expect(quickUpdateToast('is_due', false),
          'বকেয়া পরিশোধ হয়েছে হিসেবে চিহ্নিত করা হয়েছে');
    });
    test('mark paid clears dates/flags, sets last_paid today Dhaka', () {
      final u = markPaidUpdates(base);
      expect(u['loan_payment_date'], isNull);
      expect(u['expected_payment_date'], isNull);
      expect(u['is_due'], isFalse);
      expect(u['is_called'], isFalse);
      expect(u['last_paid_date'], '2027-01-02');
    });
    test('auto-overdue candidates', () {
      final data = <DbRow>[
        {'id': 1, 'loan_payment_date': '2027-01-01', 'is_due': false},
        {'id': 2, 'loan_payment_date': '2027-01-02', 'is_due': false},
        {
          'id': 3,
          'loan_payment_date': '2026-12-01',
          'is_due': false,
          'loan_cleared_date': '2026-12-02'
        },
        {'id': 4, 'loan_payment_date': '2026-12-01', 'is_due': true},
        {'id': 5, 'is_due': false},
      ];
      expect(autoOverdueCandidates(data, base).map((m) => m['id']), [1]);
    });
  });

  group('Phase A filters, grouping, stats', () {
    final members = <DbRow>[
      {
        'id': 1,
        'full_name': 'রহিমা',
        'phone_number': '01711111111',
        'vo_number': 2,
        'is_due': true,
        'is_called': true,
        'member_number': '10',
        'extra_amount': 300,
      },
      {
        'id': 2,
        'full_name': 'করিমা',
        'phone_number': '01822222222',
        'vo_number': 1,
        'is_due': false,
        'is_called': false,
        'member_number': '2',
        'extra_amount': 700,
        'loan_payment_date': '2027-01-02',
      },
      {
        'id': 3,
        'full_name': 'সালমা',
        'vo_number': 2,
        'is_due': true,
        'is_called': false,
        'member_number': '1',
        'last_paid_date': '2027-01-02',
      },
    ];
    test('search by name/phone, VO/due/called filters', () {
      expect(filterMembers(members, query: 'রহিম').length, 1);
      expect(filterMembers(members, query: '0182').length, 1);
      expect(filterMembers(members, voNumber: 2).length, 2);
      expect(filterMembers(members, filterDue: 'due').length, 2);
      expect(filterMembers(members, filterDue: 'clear').length, 1);
      expect(
          filterMembers(members, filterDue: 'paid_today', base: base).length,
          1);
      expect(filterMembers(members, filterCalled: 'called').length, 1);
      expect(filterMembers(members, filterCalled: 'not-called').length, 2);
    });
    test('member_number numeric sort for VO detail', () {
      final sorted = [...members]..sort(compareMemberNumber);
      expect(sorted.map((m) => m['id']), [3, 2, 1]);
    });
    test('group by VO: count desc vs number asc', () {
      expect(groupMembersByVo(members, byCountDesc: true).map((g) => g.$1),
          [2, 1]);
      expect(groupMembersByVo(members).map((g) => g.$1), [1, 2]);
      expect(sumExtraAmount(members), 1000);
    });
    test('VO stats: total/called/due/today (cleared excluded)', () {
      final data = <DbRow>[
        ...members,
        {
          'id': 4,
          'vo_number': 1,
          'is_called': true,
          'loan_payment_date': '2027-01-02',
          'loan_cleared_date': '2027-01-01',
        },
      ];
      final s = voStatsOf(data, 1, base);
      expect(s.totalMembers, 2);
      expect(s.calledMembers, 1);
      expect(s.todayPayments, 1);
      expect(s.dueMembers, 0);
    });
  });

  group('Phase A report helpers', () {
    test('days overdue Dhaka calendar', () {
      expect(daysOverdue('2027-01-01', base), 1);
      expect(daysOverdue('2026-12-03', base), 30);
      expect(daysOverdue('2027-01-02', base), isNull);
      expect(daysOverdue('2027-01-05', base), isNull);
      expect(daysOverdue(null, base), isNull);
    });
    test('format date bn + intl phone', () {
      expect(formatDateBn('2027-01-02'), '২ জানু ২০২৭');
      expect(formatDateBn(null), '—');
      expect(intlPhone('01711111111'), '8801711111111');
      expect(intlPhone('8801711111111'), '8801711111111');
      expect(intlPhone('+880 1711-111111'), '8801711111111');
    });
    test('installment badge date and current-year count', () {
      final m = {'loan_disbursement_date': '2026-12-10'};
      expect(installmentKistiDate(m, 1), '2027-01-10');
      expect(installmentKistiDate(m, 12), '2027-12-10');
      // disbursed Jan 2027, base Jan 2027: no installment due yet
      expect(
          currentYearCountOf({'loan_disbursement_date': '2027-01-01'}, base),
          0);
      // disbursed Jan 2027, base Apr 2027: Feb+Mar+Apr unpaid = 3
      final apr = DateTime.utc(2027, 4, 15, 6);
      expect(
          currentYearCountOf({'loan_disbursement_date': '2027-01-10'}, apr),
          3);
      expect(
          currentYearCountOf({
            'loan_disbursement_date': '2027-01-10',
            'last_paid_date': '2027-03-05'
          }, apr),
          2);
    });
  });

  group('Phase B collections/khata', () {
    test('collection payload defaults', () {
      final p = collectionFormPayload({
        'member_id': 'm1',
        'transaction_date': '2027-01-02',
        'prev_savings': '',
        'current_savings': '500',
        'prev_installment': '1000.5',
        'current_installment': '',
        'bkash_number': '',
        'khata_written': 'না',
      });
      expect(p['prev_savings'], 0);
      expect(p['current_savings'], 500);
      expect(p['prev_installment'], 1000.5);
      expect(p['bkash_number'], isNull);
      expect(p['khata_written'], false);
      expect(
        collectionFormPayload({'khata_written': 'হ্যা'})['khata_written'],
        true,
      );
    });
    test('unwritten filter + VO grouping + search', () {
      final cols = <DbRow>[
        {
          'id': 1,
          'status': 'pending',
          'khata_written': false,
          'bkash_number': '01711',
          'members': {
            'full_name': 'রহিমা',
            'member_number': '5',
            'vo_number': 3,
          },
        },
        {
          'id': 2,
          'status': 'completed',
          'khata_written': null,
          'members': {
            'full_name': 'করিমা',
            'member_number': '7',
            'vo_number': 1,
          },
        },
        {
          'id': 3,
          'status': 'pending',
          'khata_written': true,
          'members': {
            'full_name': 'সালমা',
            'member_number': '9',
            'vo_number': 1,
          },
        },
        {'id': 4, 'status': 'pending', 'khata_written': false},
      ];
      expect(collectionsByStatus(cols, 'pending').length, 3);
      expect(unwrittenKhataOf(cols).length, 3);
      final byVo = unwrittenKhataByVo(cols);
      expect(byVo.map((g) => g.$1).toList(), ['1', '3', '?']);
      expect(khataSearchMatch('3', cols[0], 'রহি'), true);
      expect(khataSearchMatch('3', cols[0], '017'), true);
      expect(khataSearchMatch('3', cols[0], '3'), true);
      expect(khataSearchMatch('3', cols[0], 'করিমা'), false);
      expect(khataSearchMatch('3', cols[0], '  '), true);
    });
  });

  group('Phase B loans', () {
    test('validation order and payload', () {
      expect(validateLoanForm({}), 'ভিও নম্বর দিন');
      expect(validateLoanForm({'vo_number': '2'}), 'সদস্যের নাম দিন');
      expect(
        validateLoanForm({'vo_number': '2', 'member_name': 'ক'}),
        'টাকার পরিমাণ দিন',
      );
      expect(
        validateLoanForm({
          'vo_number': '2',
          'member_name': 'ক',
          'loan_amount': '5000',
        }),
        isNull,
      );
      final p = loanFormPayload({
        'application_type': 'savings',
        'member_name': 'ক',
        'vo_number': '2',
        'loan_amount': '5000',
        'disbursement_date': '',
        'status': 'completed',
      });
      expect(p['vo_number'], 2);
      expect(p['loan_amount'], 5000);
      expect(p['disbursement_date'], isNull);
      expect(p['status'], 'completed'); // edit-এ status অপরিবর্তিত
      expect(loanFormPayload({})['status'], 'pending');
    });
  });

  group('Phase B books', () {
    final books = <DbRow>[
      {
        'id': 1,
        'vo_number': 2,
        'membership_status': 'running',
        'return_status': 'with-me',
      },
      {
        'id': 2,
        'vo_number': 1,
        'membership_status': 'running',
        'return_status': 'returned',
      },
      {
        'id': 3,
        'vo_number': 2,
        'membership_status': 'cancelled',
        'return_status': 'with-me',
      },
    ];
    test('validation + payload', () {
      expect(validateBookForm('', ''), 'সদস্যের নাম দিন');
      expect(validateBookForm('ক', ''), 'ভিও নম্বর দিন');
      expect(validateBookForm('ক', '2'), isNull);
      final p = bookFormPayload(
        memberName: ' ক ',
        voNumber: '2',
        membershipStatus: 'running',
        note: 'n',
      );
      expect(p['member_name'], 'ক');
      expect(p['vo_number'], 2);
      expect(p['return_status'], 'with-me');
    });
    test('filters, grouping, vo chips', () {
      expect(booksByMembership(books, 'running').length, 2);
      expect(booksByMembership(books, 'all').length, 3);
      expect(
        filterBooks(
          books,
          membershipStatus: 'all',
          selectedVo: '2',
          activeTab: 'with-me',
        ).length,
        2,
      );
      expect(groupBooksByVo(books).map((g) => g.$1).toList(), [1, 2]);
      expect(bookVoNumbers(books), [1, 2]);
    });
  });

  group('Phase B notes/cash', () {
    test('note colors incl legacy', () {
      expect(noteColorFor('#dcfce7'), ('#dcfce7', '#059669'));
      expect(noteColorFor('#e0e7ff'), noteColors[2]);
      expect(noteColorFor('#ffedd5'), noteColors[0]);
      expect(noteColorFor(null), noteColors[0]);
      expect(noteColorFor('unknown'), noteColors[0]);
    });
    test('cash totals + js parseInt', () {
      final t = cashTotals({1000: '2', 500: '3', 5: '4', 100: ''});
      expect(t.grandTotal, 2000 + 1500 + 20);
      expect(t.totalNotes, 9);
      expect(jsParseInt('12abc'), 12);
      expect(jsParseInt(''), 0);
      expect(jsParseInt(null), 0);
      expect(cashDenominations.length, 8);
      expect(cashDenominations.first.$1, 1000);
      expect(cashDenominations.last.$1, 5);
    });
    test('bn number + dhaka iso date', () {
      expect(formatBnNumber(0), '০');
      expect(formatBnNumber(123456), '১,২৩,৪৫৬');
      expect(formatBnNumber(1000), '১,০০০');
      // 2027-01-01 19:00 UTC = 2027-01-02 Dhaka
      expect(dhakaDateOfIso('2027-01-01T19:00:00Z'), '2027-01-02');
      expect(dhakaDateOfIso(null), isNull);
    });
  });
}
