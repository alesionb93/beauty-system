-- Cron jobs do beauty-system no Supabase self-hosted (Coolify).
-- Recriados a partir do Supabase Cloud na migração de 2026-12-06.
-- Uso: psql "$DB_URL" -v srk="<SERVICE_ROLE_KEY>" -f supabase/coolify/cron.sql
-- As Edge Functions são chamadas pela rede interna (supabase-kong:8000).

select cron.unschedule(jobname) from cron.job
 where jobname in ('notify-reminders-5min','notify-inactive-customers-daily','reconcile_auto_concluded_at');

select cron.schedule('notify-reminders-5min', '*/5 * * * *', format($c$
  SELECT net.http_post(
    url     := 'http://supabase-kong:8000/functions/v1/notify-reminders',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer %s'),
    body    := '{}'::jsonb
  );
$c$, :'srk'));

-- Já estava assim no cloud: depende de app.settings.supabase_url e
-- app.settings.service_role_key, que nunca foram definidos (o job falha).
select cron.schedule('notify-inactive-customers-daily', '0 13 * * *', $c$
  SELECT net.http_post(
    url := current_setting('app.settings.supabase_url') || '/functions/v1/notify-inactive-customers',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
    ),
    body := '{}'::jsonb
  ) AS request_id;
$c$);

select cron.schedule('reconcile_auto_concluded_at', '*/5 * * * *', $c$ SELECT public.fn_reconcile_auto_concluded_at(5000); $c$);
