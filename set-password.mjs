// Utilitário de suporte: altera a senha de um usuário.
// Uso: SUPABASE_SERVICE_ROLE_KEY=... node set-password.mjs <user_id> <nova_senha>
// Nunca coloque a service_role key neste arquivo: o repositório é público.
import { createClient } from '@supabase/supabase-js'

const [userId, password] = process.argv.slice(2)
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!userId || !password || !serviceRoleKey) {
  console.error('Uso: SUPABASE_SERVICE_ROLE_KEY=... node set-password.mjs <user_id> <nova_senha>')
  process.exit(1)
}

const supabase = createClient(process.env.SUPABASE_URL || 'https://supabase.slotty.com.br', serviceRoleKey)

const { error } = await supabase.auth.admin.updateUserById(userId, { password })

if (error) {
  console.error(error)
  process.exit(1)
} else {
  console.log('✅ Senha alterada com sucesso!')
}
