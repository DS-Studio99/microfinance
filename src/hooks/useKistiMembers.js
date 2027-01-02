import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useVOGroups } from './useVOGroups'

// ৭টি কিস্তি রিপোর্টের অভিন্ন data hook: members fetch → transform (filter)
// → search → disabled VO বাদ → VO অনুযায়ী group।
//
// family 'date' (আজ/আগামীকাল/৭ দিন): query-তে loan_cleared_date null +
// loan_payment_date অনুযায়ী order; group সদস্য-সংখ্যা অনুযায়ী সাজানো;
// summary-তে raw members লাগে বলে members আলাদা করে ফেরত দেওয়া হয়।
// family 'installment' (১ম/২য়/শেষ/চলতি বছর): plain select, search আছে,
// group VO নম্বর অনুযায়ী সাজানো।
export const useKistiMembers = ({ family, transform, errorLabel }) => {
  const { voGroups, disabledVoNumbers } = useVOGroups()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase.from('members').select('*')
      if (family === 'date') {
        query = query
          .is('loan_cleared_date', null)
          .order('loan_payment_date', { ascending: true })
      }
      const { data, error } = await query
      if (error) throw error
      setMembers(transform(data))
    } catch (err) {
      console.error(errorLabel, err)
    } finally {
      setLoading(false)
    }
  }, [family, transform, errorLabel])

  useEffect(() => { fetchMembers() }, [fetchMembers])

  const filteredMembers = useMemo(() => {
    if (family === 'date') {
      return members.filter(m => !disabledVoNumbers.includes(m.vo_number))
    }
    const q = search.toLowerCase()
    const disabledSet = new Set((disabledVoNumbers || []).map(Number))
    const active = members.filter(m => !disabledSet.has(Number(m.vo_number)))
    return active.filter(m =>
      (m.full_name && m.full_name.toLowerCase().includes(q)) ||
      (m.member_number && String(m.member_number).toLowerCase().includes(q)) ||
      (m.phone_number && m.phone_number.includes(q)) ||
      String(m.vo_number).includes(q)
    )
  }, [family, members, search, disabledVoNumbers])

  const byVO = useMemo(() => {
    const map = {}
    filteredMembers.forEach(m => {
      if (!map[m.vo_number]) map[m.vo_number] = []
      map[m.vo_number].push(m)
    })
    const entries = Object.entries(map)
    if (family === 'date') {
      entries.sort(([, a], [, b]) => b.length - a.length)
    } else {
      entries.sort(([a], [b]) => Number(a) - Number(b))
    }
    return entries.map(([voNum, mems]) => ({
      voNum: parseInt(voNum),
      members: mems,
      vo: voGroups.find(v => v.vo_number === parseInt(voNum)),
    }))
  }, [family, filteredMembers, voGroups])

  return { members, filteredMembers, byVO, loading, search, setSearch, fetchMembers }
}
