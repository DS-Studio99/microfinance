import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { todayDhaka, dhakaDatePlusDays, currentYearDhaka, currentYearMonthDhaka } from '../lib/date'

export const useVOGroups = () => {
  const [voGroups, setVoGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchVOGroups = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error: fetchError } = await supabase
        .from('vo_groups')
        .select('*')
        .order('vo_number', { ascending: true })

      if (fetchError) throw fetchError
      setVoGroups(data || [])
    } catch (err) {
      setError(err.message)
      toast.error('ভিও গ্রুপের তথ্য লোড করতে ব্যর্থ হয়েছে')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchVOGroups()
  }, [fetchVOGroups])

  const addVOGroup = async (voData) => {
    try {
      const { data, error } = await supabase
        .from('vo_groups')
        .insert([voData])
        .select()
        .single()

      if (error) throw error
      toast.success('নতুন ভিও সফলভাবে যোগ করা হয়েছে')
      fetchVOGroups()
      return { data, error: null }
    } catch (err) {
      if (err.code === '23505') {
        toast.error('এই ভিও নম্বর ইতিমধ্যে বিদ্যমান')
      } else {
        toast.error('ভিও যোগ করতে ব্যর্থ হয়েছে')
      }
      return { data: null, error: err }
    }
  }

  const updateVOGroup = async (id, voData) => {
    try {
      const { data, error } = await supabase
        .from('vo_groups')
        .update(voData)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      toast.success('ভিও সফলভাবে আপডেট করা হয়েছে')
      fetchVOGroups()
      return { data, error: null }
    } catch (err) {
      if (err.code === '23505') {
        toast.error('এই ভিও নম্বর ইতিমধ্যে বিদ্যমান')
      } else {
        toast.error('ভিও আপডেট করতে ব্যর্থ হয়েছে')
      }
      return { data: null, error: err }
    }
  }

  const deleteVOGroup = async (id) => {
    try {
      const { error } = await supabase
        .from('vo_groups')
        .delete()
        .eq('id', id)

      if (error) throw error
      toast.success('ভিও সফলভাবে মুছে ফেলা হয়েছে')
      fetchVOGroups()
      return { error: null }
    } catch (err) {
      toast.error('ভিও মুছে ফেলতে ব্যর্থ হয়েছে')
      return { error: err }
    }
  }

  const toggleVODisabled = async (id, isDisabled) => {
    try {
      const { error } = await supabase
        .from('vo_groups')
        .update({ is_disabled: isDisabled })
        .eq('id', id)

      if (error) throw error
      toast.success(isDisabled ? 'ভিও ডিসেবল করা হয়েছে' : 'ভিও এনাবল করা হয়েছে')
      fetchVOGroups()
      return { error: null }
    } catch (err) {
      toast.error('ভিও আপডেট করতে ব্যর্থ হয়েছে')
      return { error: err }
    }
  }

  // Active VOs (not disabled) - use this for filtering data everywhere
  const activeVoGroups = useMemo(() => voGroups.filter(vo => !vo.is_disabled), [voGroups])
  const disabledVoNumbers = useMemo(() => voGroups.filter(vo => vo.is_disabled).map(vo => vo.vo_number), [voGroups])

  return {
    voGroups,
    activeVoGroups,
    disabledVoNumbers,
    loading,
    error,
    fetchVOGroups,
    addVOGroup,
    updateVOGroup,
    deleteVOGroup,
    toggleVODisabled,
  }
}

export const useDashboardStats = () => {
  const [stats, setStats] = useState({
    totalMembers: 0,
    totalVOs: 0,
    todayPayments: 0,
    tomorrowPayments: 0,
    nextWeekPayments: 0,
    todayConfirmed: 0,
    tomorrowConfirmed: 0,
    nextWeekConfirmed: 0,
    dueMembers: 0,
    pendingCollections: 0,
    totalDueAmount: 0,
    totalLoanApplications: 0,
    totalBooks: 0,
    totalNotes: 0,
    unwrittenKhata: 0,
    latePayers: 0,
    firstKistiCount: 0,
    secondKistiCount: 0,
    totalCurrentYearKistiCount: 0,
    currentYear: currentYearDhaka(),
    firstKistiList: [],
    secondKistiList: [],
    currentYearKistiList: [],
  })
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    setLoading(true)
    try {
      const today = todayDhaka()
      const tomorrow = dhakaDatePlusDays(1)
      const nextWeek = dhakaDatePlusDays(7)
      const currentYear = currentYearDhaka()
      const currentYM = currentYearMonthDhaka()

      // One parallel round-trip set. Members are fetched once with only
      // the columns dashboard calculations need, instead of four
      // sequential member queries (including one select('*')).
      const [
        voRes,
        membersRes,
        pendingCollectionsRes,
        runningBooksRes,
        loanAppsRes,
        notesRes,
        unwrittenKhataRes,
      ] = await Promise.all([
        supabase.from('vo_groups').select('vo_number, is_disabled'),
        supabase
          .from('members')
          .select('id, vo_number, is_due, is_late_payer, loan_payment_date, expected_payment_date, is_confirmed, extra_amount, loan_disbursement_date, loan_cleared_date, last_paid_date'),
        supabase
          .from('collections')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase
          .from('book_collections')
          .select('id', { count: 'exact', head: true })
          .eq('return_status', 'with-me')
          .eq('membership_status', 'running'),
        supabase
          .from('loan_applications')
          .select('disbursement_date, application_type, loan_amount', { count: 'exact' })
          .eq('status', 'pending'),
        supabase.from('notes').select('id', { count: 'exact', head: true }),
        supabase
          .from('collections')
          .select('id', { count: 'exact', head: true })
          .or('khata_written.eq.false,khata_written.is.null'),
      ])

      for (const [label, result] of [
        ['VO groups', voRes],
        ['members', membersRes],
        ['pending collections', pendingCollectionsRes],
        ['running books', runningBooksRes],
        ['loan applications', loanAppsRes],
        ['notes', notesRes],
        ['unwritten khata', unwrittenKhataRes],
      ]) {
        if (result.error) console.warn(`Dashboard ${label} fetch failed:`, result.error)
      }

      const voGroups = voRes.data || []
      const disabledVoSet = new Set(
        voGroups.filter(vo => vo.is_disabled).map(vo => Number(vo.vo_number))
      )
      const activeMembers = (membersRes.data || [])
        .filter(member => !disabledVoSet.has(Number(member.vo_number)))
      const activeKisti = activeMembers.filter(member => !member.loan_cleared_date)

      const paymentsOn = (date) => activeKisti.filter(member =>
        member.loan_payment_date === date || member.expected_payment_date === date
      )
      const todayList = paymentsOn(today)
      const tomorrowList = paymentsOn(tomorrow)
      const nextWeekList = paymentsOn(nextWeek)

      let todayLoanCount = 0, todayLoanAmount = 0
      let tomorrowLoanCount = 0, tomorrowLoanAmount = 0
      let todaySavingsCount = 0, todaySavingsAmount = 0
      let tomorrowSavingsCount = 0, tomorrowSavingsAmount = 0

      for (const app of loanAppsRes.data || []) {
        const isSavings = app.application_type === 'savings'
        if (app.disbursement_date === today) {
          if (isSavings) {
            todaySavingsCount++
            todaySavingsAmount += app.loan_amount || 0
          } else {
            todayLoanCount++
            todayLoanAmount += app.loan_amount || 0
          }
        } else if (app.disbursement_date === tomorrow) {
          if (isSavings) {
            tomorrowSavingsCount++
            tomorrowSavingsAmount += app.loan_amount || 0
          } else {
            tomorrowLoanCount++
            tomorrowLoanAmount += app.loan_amount || 0
          }
        }
      }

      const safeAddMonths = (baseDate, months) => {
        try {
          const dt = new Date(baseDate.getTime())
          const day = dt.getDate()
          dt.setDate(1)
          dt.setMonth(dt.getMonth() + months)
          const maxDays = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate()
          dt.setDate(Math.min(day, maxDays))
          const yr = dt.getFullYear()
          const mo = String(dt.getMonth() + 1).padStart(2, '0')
          const da = String(dt.getDate()).padStart(2, '0')
          return `${yr}-${mo}-${da}`
        } catch { return null }
      }

      const safeParseDate = (dateStr) => {
        try {
          if (!dateStr) return null
          const clean = String(dateStr).split('T')[0].split(' ')[0].trim()
          if (clean.includes('-')) {
            const parts = clean.split('-')
            if (parts.length === 3 && parts[0].length === 4) {
              const yr = parseInt(parts[0], 10)
              const mo = parseInt(parts[1], 10)
              const da = parseInt(parts[2], 10)
              if (!isNaN(yr) && !isNaN(mo) && !isNaN(da)) {
                return new Date(yr, mo - 1, da)
              }
            }
          }
          const fallback = new Date(dateStr)
          return isNaN(fallback.getTime()) ? null : fallback
        } catch { return null }
      }

      const firstKistiList = []
      const secondKistiList = []
      const currentYearKistiList = []
      const lastKistiList = []
      let totalCurrentYearKistiCount = 0

      for (const member of activeMembers) {
        try {
          if (!member.loan_disbursement_date || member.loan_cleared_date) continue

          const disbDate = safeParseDate(member.loan_disbursement_date)
          if (!disbDate) continue
          const disbDateStr = member.loan_disbursement_date
          const paidThisMonth = member.last_paid_date &&
            String(member.last_paid_date).substring(0, 7) === currentYM

          const firstKistiDate = safeAddMonths(disbDate, 1)
          if (firstKistiDate?.substring(0, 7) === currentYM && !paidThisMonth) {
            firstKistiList.push({ ...member, loan_disbursement_date: disbDateStr, firstKistiDate })
          }

          const secondKistiDate = safeAddMonths(disbDate, 2)
          if (secondKistiDate?.substring(0, 7) === currentYM && !paidThisMonth) {
            secondKistiList.push({ ...member, loan_disbursement_date: disbDateStr, secondKistiDate })
          }

          const lastKistiDate = safeAddMonths(disbDate, 12)
          if (lastKistiDate?.substring(0, 7) === currentYM && !paidThisMonth) {
            lastKistiList.push({ ...member, loan_disbursement_date: disbDateStr, lastKistiDate })
          }

          if (disbDate.getFullYear() === currentYear) {
            let countCurrentYear = 0
            const datesCurrentYear = []
            for (let i = 1; i <= 12; i++) {
              const kistiDate = safeAddMonths(disbDate, i)
              if (!kistiDate) continue
              const kistiYM = kistiDate.substring(0, 7)
              if (kistiYM > currentYM) break
              if (Number(kistiDate.substring(0, 4)) === currentYear) {
                const paidMonth = member.last_paid_date &&
                  String(member.last_paid_date).substring(0, 7) === kistiYM
                if (!paidMonth) {
                  countCurrentYear++
                  datesCurrentYear.push(kistiDate)
                }
              }
            }
            if (countCurrentYear > 0) {
              currentYearKistiList.push({
                ...member,
                loan_disbursement_date: disbDateStr,
                countCurrentYear,
                datesCurrentYear,
              })
              totalCurrentYearKistiCount += countCurrentYear
            }
          }
        } catch (memberErr) {
          console.warn('Error processing member for kisti:', member?.id, memberErr)
        }
      }

      setStats({
        totalMembers: activeMembers.length,
        totalVOs: voGroups.filter(vo => !vo.is_disabled).length,
        todayPayments: todayList.length,
        tomorrowPayments: tomorrowList.length,
        nextWeekPayments: nextWeekList.length,
        todayConfirmed: todayList.filter(member => member.is_confirmed).length,
        tomorrowConfirmed: tomorrowList.filter(member => member.is_confirmed).length,
        nextWeekConfirmed: nextWeekList.filter(member => member.is_confirmed).length,
        dueMembers: activeMembers.filter(member => member.is_due).length,
        pendingCollections: pendingCollectionsRes.count || 0,
        totalDueAmount: activeMembers
          .filter(member => member.extra_amount > 0)
          .reduce((sum, member) => sum + (member.extra_amount || 0), 0),
        totalLoanApplications: loanAppsRes.count || 0,
        todayLoanCount, todayLoanAmount,
        tomorrowLoanCount, tomorrowLoanAmount,
        todaySavingsCount, todaySavingsAmount,
        tomorrowSavingsCount, tomorrowSavingsAmount,
        runningBooks: runningBooksRes.count || 0,
        totalNotes: notesRes.count || 0,
        unwrittenKhata: unwrittenKhataRes.count || 0,
        latePayers: activeMembers.filter(member => member.is_late_payer).length,
        firstKistiCount: firstKistiList.length,
        secondKistiCount: secondKistiList.length,
        totalCurrentYearKistiCount,
        currentYear,
        lastKistiCount: lastKistiList.length,
        firstKistiList,
        secondKistiList,
        currentYearKistiList,
        lastKistiList,
      })
    } catch (err) {
      console.error('Stats fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  return { stats, loading, fetchStats }
}

export const useVOStats = (voNumber) => {
  const [stats, setStats] = useState({
    totalMembers: 0,
    calledMembers: 0,
    todayPayments: 0,
    dueMembers: 0,
  })
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    if (!voNumber) return
    setLoading(true)
    try {
      const today = todayDhaka()

      const [totalRes, calledRes, dueRes] = await Promise.all([
        supabase.from('members').select('id', { count: 'exact', head: true }).eq('vo_number', voNumber),
        supabase.from('members').select('id', { count: 'exact', head: true }).eq('vo_number', voNumber).eq('is_called', true),
        supabase.from('members').select('id', { count: 'exact', head: true }).eq('vo_number', voNumber).eq('is_due', true),
      ])

      const { data: voKistiData } = await supabase
        .from('members')
        .select('loan_payment_date, expected_payment_date')
        .eq('vo_number', voNumber)
        .is('loan_cleared_date', null)

      const voTodayCount = (voKistiData || []).filter(m =>
        (m.loan_payment_date && m.loan_payment_date === today) ||
        (m.expected_payment_date && m.expected_payment_date === today)
      ).length

      setStats({
        totalMembers: totalRes.count || 0,
        calledMembers: calledRes.count || 0,
        todayPayments: voTodayCount,
        dueMembers: dueRes.count || 0,
      })
    } catch (err) {
      console.error('VO Stats fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [voNumber])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  return { stats, loading, fetchStats }
}
