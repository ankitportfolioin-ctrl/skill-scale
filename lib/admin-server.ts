import 'server-only'
import type { NextRequest } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase-server'

export async function requireAdmin(req: NextRequest) {
  const client = getSupabaseServer(req)
  const { data: authData, error: authError } = await client.auth.getUser()
  if (authError || !authData.user) return { client, user: null }

  const { data: admin, error: adminError } = await client
    .from('admins')
    .select('id')
    .eq('id', authData.user.id)
    .eq('enabled', true)
    .maybeSingle()

  if (adminError || !admin) return { client, user: null }
  return { client, user: authData.user }
}
