-- Add missing tables for full Supabase integration

-- Groups / Communities (Discoverable)
create table if not exists groups (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  description text,
  avatar_url text,
  member_count integer default 1,
  category text,
  posts_count integer default 0,
  created_at timestamp with time zone default current_timestamp,
  updated_at timestamp with time zone default current_timestamp
);

-- Group Memberships
create table if not exists group_members (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid references groups(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  role text default 'member',
  joined_at timestamp with time zone default current_timestamp,
  unique(group_id, user_id)
);

-- Notifications
create type notification_type as enum ('friend_request', 'friend_accepted', 'message', 'group_invite', 'system');
create table if not exists notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  from_user_id uuid references profiles(id) on delete cascade,
  type notification_type not null,
  title text not null,
  content text not null,
  data jsonb default '{}',
  is_read boolean default false,
  created_at timestamp with time zone default current_timestamp
);

-- RLS for groups
alter table groups enable row level security;
create policy "Public groups are viewable by everyone" on groups for select using (true);

-- RLS for group_members
alter table group_members enable row level security;
create policy "Users can see their own memberships" on group_members for select using (auth.uid() = user_id);
create policy "Users can join groups" on group_members for insert with check (auth.uid() = user_id);
create policy "Users can leave groups" on group_members for delete using (auth.uid() = user_id);

-- RLS for notifications
alter table notifications enable row level security;
create policy "Users can see their own notifications" on notifications for select using (auth.uid() = user_id);
create policy "Users can update their own notifications" on notifications for update using (auth.uid() = user_id);

-- Enable Realtime
alter publication supabase_realtime add table groups, group_members, notifications;

-- RPC for member count management
create or replace function increment_group_members(group_id uuid)
returns void as $$
begin
  update groups
  set member_count = member_count + 1
  where id = group_id;
end;
$$ language plpgsql;

create or replace function decrement_group_members(group_id uuid)
returns void as $$
begin
  update groups
  set member_count = member_count - 1
  where id = group_id;
end;
$$ language plpgsql;
