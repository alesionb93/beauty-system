// Utilitário de suporte: redefine a senha de um usuário.
// Uso: SUPABASE_SERVICE_ROLE_KEY=... node reset-user.js <user_id> <nova_senha>
// Nunca coloque a service_role key neste arquivo: o repositório é público.
const { createClient } = require('@supabase/supabase-js')

const [userId, password] = process.argv.slice(2)
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!userId || !password || !serviceRoleKey) {
  console.error('Uso: SUPABASE_SERVICE_ROLE_KEY=... node reset-user.js <user_id> <nova_senha>')
  process.exit(1)
}

const supabase = createClient(process.env.SUPABASE_URL || 'https://supabase.slotty.com.br', serviceRoleKey)

async function atualizarUsuario() {
  const { error } = await supabase.auth.admin.updateUserById(userId, {
    password,
    email_confirm: true,
  })

  if (error) {
    console.error(error)
    process.exit(1)
  }

  console.log('Usuário atualizado com sucesso!')
}

atualizarUsuario()
