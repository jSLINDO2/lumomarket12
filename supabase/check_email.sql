-- ============================================================
-- VexaGG — Diagnóstico: verificar se o e-mail já existe
-- Execute esta consulta primeiro (só leitura, não apaga nada)
-- para ver se há resíduos de tentativas anteriores de cadastro.
-- ============================================================

select id, email, created_at, email_confirmed_at, confirmation_sent_at
from auth.users
where email = 'jeansantoss9091@gmail.com';
