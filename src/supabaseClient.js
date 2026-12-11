import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://vclfjsxtnklplxjwwdby.supabase.co'
const supabaseKey = 'sb_publishable_-T133kZOD1wVo7QKbwZJPQ_PwKsevCh'

export const supabase = createClient(supabaseUrl, supabaseKey)
