# Migração do beauty-system: Supabase Cloud → Supabase self-hosted no Coolify

## Intenção
O beauty-system (legado) continua no ar, sem mudanças funcionais, mas sai do
Supabase Cloud (projeto `krmvgrfwoanzajlsvjvm`) para um Supabase self-hosted no
Coolify, eliminando o custo do cloud e juntando tudo no mesmo servidor do Slotty novo.

## Objetivos / não-objetivos
- **Objetivo:** mesmos dados, usuários, arquivos, funções SQL, RLS e Edge Functions
  rodando no Coolify; front só troca `SUPABASE_URL`.
- **Não-objetivo:** migrar dados para o esquema do Slotty novo (Prisma); refatorar o legado.
- **Anti-objetivo:** perder dados, forçar redefinição de senha, ou alterar o projeto
  cloud antes da virada estar validada (ele é o rollback).

## Abordagens consideradas
1. **Supabase self-hosted (template do Coolify)** — escolhida. Mesmas APIs; código intacto.
2. Postgres puro do Coolify — exigiria reescrever Auth, Storage, Edge Functions e Realtime.
3. Mesmo banco do Slotty novo — mistura esquemas e acopla falhas.

## Decisões
- Janela de manutenção agora (ninguém usando); dump/restore, sem replicação.
- Reaproveitar o **JWT secret legado** do cloud → `anon`/`service_role` keys idênticas,
  sessões continuam válidas.
- Subdomínio próprio via Cloudflare (ex.: `supabase.slotty.com.br`) — *a confirmar*.
- Projeto Coolify **Slotty**, ambiente production. Servidor tem folga (32 GB RAM, ~10 GB em uso).
- MCP do cloud em modo read-only; credenciais em `.env.migration` (fora do git).

## Passos
1. **Inventário (cloud):** extensões, cron jobs (pg_cron), webhooks/pg_net, buckets,
   secrets das Edge Functions, config de Auth (SMTP, redirect URLs, site URL), tamanho do banco.
2. **Subir Supabase no Coolify** com JWT secret do cloud; domínio + Cloudflare; validar Studio/API.
3. **Banco:** `pg_dump` de roles, `public` (schema+dados), `auth` (dados), `storage` (dados)
   e cron jobs → restore no self-hosted. Conferir contagem de linhas por tabela.
4. **Storage:** copiar arquivos dos 3 buckets (`agenda-assets`, `profissionais`,
   `tenant-logos`) via API com service role.
5. **Edge Functions:** copiar as 11 funções de `supabase/functions` para o volume
   do edge-runtime; configurar secrets (VAPID, APP_PUBLIC_URL, PUBLIC_BOOKING_BASE_URL etc.).
6. **Auth:** replicar site URL, redirect URLs e SMTP.
7. **Virada:** trocar `SUPABASE_URL` no `config.js` e no deploy do front; recriar cron jobs
   que chamam Edge Functions apontando para a nova URL.
8. **Validação:** login, agenda, agendamento público, upload de imagem, notificação
   WhatsApp, lembretes; rodar Playwright.
9. **Rollback:** voltar `SUPABASE_URL` para o cloud (intocado). Pausar o projeto cloud
   só após alguns dias estável.

## Deixado para quem executa
Ordem exata de flags do `pg_dump`/restore, ajustes de versão do Postgres entre cloud e
self-hosted, e onde o front está hospedado (para trocar a URL no deploy).
