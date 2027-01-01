import { create } from 'zustand'
import { supabase } from '../lib/supabase'

// Role আসে public.profiles থেকে (ধাপ ১ migration)।
// Profile না থাকলে role null — delete/restore UI দেখাবে না,
// আর RLS-ও data access দেবে না।
const fetchProfile = async (user) => {
  if (!user) return { role: null, allowOwnEdit: false, allowOwnDelete: false }
  const { data, error } = await supabase
    .from('profiles')
    .select('role, allow_own_edit, allow_own_delete')
    .eq('id', user.id)
    .maybeSingle()
  if (error || !data) return { role: null, allowOwnEdit: false, allowOwnDelete: false }
  return {
    role: data.role,
    allowOwnEdit: data.allow_own_edit !== false,
    allowOwnDelete: data.allow_own_delete !== false,
  }
}

export const useAuthStore = create((set) => ({
  user: null,
  session: null,
  role: null,
  allowOwnEdit: false,
  allowOwnDelete: false,
  loading: true,

  setUser: (user) => set({ user }),
  setSession: (session) => set({ session, user: session?.user ?? null }),
  setLoading: (loading) => set({ loading }),

  signOut: async () => {
    await supabase.auth.signOut()
    set({ user: null, session: null, role: null, allowOwnEdit: false, allowOwnDelete: false })
  },

  initialize: async () => {
    set({ loading: true })
    const { data: { session } } = await supabase.auth.getSession()
    const profile = await fetchProfile(session?.user ?? null)
    set({ session, user: session?.user ?? null, ...profile, loading: false })

    supabase.auth.onAuthStateChange(async (_event, session) => {
      const profile = await fetchProfile(session?.user ?? null)
      set({ session, user: session?.user ?? null, ...profile })
    })
  },
}))

// Settings থেকে নিজের toggle বদলানো (profiles-এ সংরক্ষিত হয়)
export const updateOwnToggles = async (patch) => {
  const { user } = useAuthStore.getState()
  if (!user) return { error: new Error('login নেই') }
  const dbPatch = {}
  if ('allowOwnEdit' in patch) dbPatch.allow_own_edit = patch.allowOwnEdit
  if ('allowOwnDelete' in patch) dbPatch.allow_own_delete = patch.allowOwnDelete
  const { error } = await supabase.from('profiles').update(dbPatch).eq('id', user.id)
  if (!error) useAuthStore.setState(patch)
  return { error }
}

// সুবিধার জন্য: const isAdmin = useAuthStore(selectIsAdmin)
export const selectIsAdmin = (state) => state.role === 'admin'

// নিজের ডাটা কিনা + toggle অনুযায়ী edit/delete পারবে কিনা (admin ব্যতিক্রম)
export const canEditRow = (state, row) =>
  state.role === 'admin' ||
  (!!state.user && row?.owner_id === state.user.id && state.allowOwnEdit)
export const canDeleteRow = (state, row) =>
  state.role === 'admin' ||
  (!!state.user && row?.owner_id === state.user.id && state.allowOwnDelete)
