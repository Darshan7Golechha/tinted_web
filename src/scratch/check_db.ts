import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

async function checkColumns() {
  const { data, error } = await supabase
    .from('profiles')
    .select('failed_login_attempts')
    .limit(1)

  if (error) {
    console.error('Error selecting failed_login_attempts:', error.message)
  } else {
    console.log('Successfully selected failed_login_attempts')
  }
}

checkColumns()
