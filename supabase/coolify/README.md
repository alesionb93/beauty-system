# Supabase self-hosted no Coolify

O backend do beauty-system roda num Supabase self-hosted no Coolify
(projeto **Slotty**, ambiente production, serviço `beauty-system-supabase`),
em `https://supabase.slotty.com.br`. O front fica em `https://sistema.slotty.com.br`.

## Edge Functions

O código-fonte fica em `supabase/functions/`. Para publicar:

```sh
COOLIFY_TOKEN=... python3 supabase/coolify/deploy-functions.py            # todas + roteador
COOLIFY_TOKEN=... python3 supabase/coolify/deploy-functions.py notify-whatsapp
```

- Mudanças em funções valem na próxima requisição.
- `functions-main/` é o roteador do edge-runtime (do template do Coolify), com um
  ajuste: `verify_jwt` por função via `FUNCTIONS_NO_VERIFY_JWT`. Depois de mudar o
  roteador, reinicie o app `supabase-edge-functions` no Coolify.
- Função nova pública (sem JWT)? Adicione o nome em `FUNCTIONS_NO_VERIFY_JWT`
  nas variáveis do serviço no Coolify.

Variáveis das funções (no serviço do Coolify): `APP_PUBLIC_URL`,
`PUBLIC_BOOKING_BASE_URL`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`,
`FUNCTIONS_VERIFY_JWT=true`, `FUNCTIONS_NO_VERIFY_JWT`.

## Cron jobs

Ver `cron.sql`.
