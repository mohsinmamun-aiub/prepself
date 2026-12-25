-- 1. First create your login: Supabase > Authentication > Users > Add user.
-- 2. Put that same email below, then run this in the SQL Editor.
insert into public.admins (user_id)
select id from auth.users where lower(email) = lower('YOUR-EMAIL-HERE')
on conflict do nothing
returning 'You are now the admin' as result;
-- If no row comes back, the email does not match a user, or you were already the admin.
