-- Create a public bucket for profile avatars if it does not already exist
insert into storage.buckets (id, name, public)
select 'profile-avatars', 'profile-avatars', true
where not exists (
  select 1 from storage.buckets where id = 'profile-avatars'
);

-- Public read access for profile avatars
create policy "Profile avatars are publicly viewable"
on storage.objects
for select
using (bucket_id = 'profile-avatars');

-- Users can upload avatars only into their own folder
create policy "Users can upload their own profile avatars"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'profile-avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can update their own profile avatars
create policy "Users can update their own profile avatars"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'profile-avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'profile-avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can delete their own profile avatars
create policy "Users can delete their own profile avatars"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'profile-avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);