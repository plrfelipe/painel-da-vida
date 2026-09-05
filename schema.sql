-- Execute once in the Supabase SQL Editor. No service-role key is used by the app.
begin;
create table if not exists public.panel_states (
 user_id uuid primary key references auth.users(id) on delete cascade,
 state jsonb not null default '{}'::jsonb check (jsonb_typeof(state)='object'),
 revision bigint not null default 1 check (revision > 0),
 updated_at timestamptz not null default now(),
 constraint panel_state_size check (octet_length(state::text) <= 1000000)
);
alter table public.panel_states enable row level security;
revoke all on public.panel_states from anon;
grant select, insert, update on public.panel_states to authenticated;
drop policy if exists own_panel_select on public.panel_states;
create policy own_panel_select on public.panel_states for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists own_panel_insert on public.panel_states;
create policy own_panel_insert on public.panel_states for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists own_panel_update on public.panel_states;
create policy own_panel_update on public.panel_states for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create or replace function public.save_panel_state(p_state jsonb,p_revision bigint)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare result_revision bigint;
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 if jsonb_typeof(p_state) is distinct from 'object' or p_revision is null or p_revision < 0 then
  raise exception 'Invalid state' using errcode='22023';
 end if;
 if p_revision=0 then
  insert into public.panel_states(user_id,state,revision) values(auth.uid(),p_state,1)
  on conflict (user_id) do nothing returning revision into result_revision;
 else
  update public.panel_states set state=p_state,revision=revision+1,updated_at=now()
   where user_id=auth.uid() and revision=p_revision returning revision into result_revision;
 end if;
 if result_revision is null then raise exception 'State conflict' using errcode='PT409'; end if;
 return jsonb_build_object('revision',result_revision);
end;
$$;
revoke all on function public.save_panel_state(jsonb,bigint) from public,anon;
grant execute on function public.save_panel_state(jsonb,bigint) to authenticated;

-- A própria pessoa pode excluir sua conta. O vínculo on delete cascade remove o estado do painel.
create or replace function public.delete_own_account()
returns void language plpgsql security definer set search_path='' as $$
declare own_id uuid := auth.uid();
begin
 if own_id is null then raise insufficient_privilege; end if;
 delete from auth.users where id=own_id;
end;
$$;
revoke all on function public.delete_own_account() from public,anon;
grant execute on function public.delete_own_account() to authenticated;

-- PDFs da biblioteca: bucket privado e uma pasta isolada por usuário.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('reading-pdfs','reading-pdfs',false,26214400,array['application/pdf'])
on conflict (id) do update set public=false,file_size_limit=26214400,allowed_mime_types=array['application/pdf'];

drop policy if exists reading_pdfs_select_own on storage.objects;
create policy reading_pdfs_select_own on storage.objects for select to authenticated
using (bucket_id='reading-pdfs' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists reading_pdfs_insert_own on storage.objects;
create policy reading_pdfs_insert_own on storage.objects for insert to authenticated
with check (bucket_id='reading-pdfs' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists reading_pdfs_update_own on storage.objects;
create policy reading_pdfs_update_own on storage.objects for update to authenticated
using (bucket_id='reading-pdfs' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='reading-pdfs' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists reading_pdfs_delete_own on storage.objects;
create policy reading_pdfs_delete_own on storage.objects for delete to authenticated
using (bucket_id='reading-pdfs' and (storage.foldername(name))[1]=(select auth.uid())::text);

-- Foto de perfil privada, limitada a uma imagem pequena por conta.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('profile-avatars','profile-avatars',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists profile_avatars_select_own on storage.objects;
create policy profile_avatars_select_own on storage.objects for select to authenticated
using (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_avatars_insert_own on storage.objects;
create policy profile_avatars_insert_own on storage.objects for insert to authenticated
with check (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_avatars_update_own on storage.objects;
create policy profile_avatars_update_own on storage.objects for update to authenticated
using (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_avatars_delete_own on storage.objects;
create policy profile_avatars_delete_own on storage.objects for delete to authenticated
using (bucket_id='profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
