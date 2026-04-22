-- Full OuChat Supabase Schema (Updated with friends)
-- PostgreSQL syntax for Supabase
-- Run in Dashboard SQL Editor

-- Enable extensions
create extension if not exists "uuid-ossp";

-- Users (profiles)
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  username text unique,
  avatar_url text,
  bio text,
  followers integer default 0,
  following integer default 0,
  is_online boolean default false,
  joined_at timestamp with time zone default current_timestamp,
  updated_at timestamp with time zone default current_timestamp
);
alter table profiles enable row level security;
create policy "Public profiles" on profiles for select using (true);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- Conversations (enhanced for groups)
create table if not exists conversations (
  id uuid primary key default uuid_generate_v4(),
  name text,
  group_name text,
  group_avatar text,
  group_description text,
  participants uuid[],
  is_group boolean default false,
  admin_ids uuid[],
  mute_notifications boolean default false,
  last_message text,
  unread_count integer default 0,
  created_at timestamp with time zone default current_timestamp,
  updated_at timestamp with time zone default current_timestamp
);
alter table conversations add column if not exists group_name text;
alter table conversations add column if not exists group_avatar text;
alter table conversations add column if not exists group_description text;
alter table conversations add column if not exists admin_ids uuid[];
alter table conversations add column if not exists mute_notifications boolean default false;
alter table conversations enable row level security;
create policy "Own conversations" on conversations for all using (auth.uid() = any(participants));
create policy "Realtime broadcasts" on conversations for insert with check (auth.uid() = any(participants));

-- Messages (enhanced with status tracking, pinning)
create type message_status as enum ('sending', 'sent', 'delivered', 'read', 'failed');
create table if not exists messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references profiles(id),
  content text not null,
  type text default 'text',
  status message_status default 'sent',
  delivered_at timestamp with time zone,
  read_at timestamp with time zone,
  reply_to_id uuid references messages(id),
  reactions jsonb default '[]',
  is_pinned boolean default false,
  pinned_at timestamp with time zone,
  pinned_by uuid references profiles(id),
  media_url text,
  created_at timestamp with time zone default current_timestamp,
  updated_at timestamp with time zone default current_timestamp
);
alter table messages add column if not exists delivered_at timestamp with time zone;
alter table messages add column if not exists read_at timestamp with time zone;
alter table messages add column if not exists is_pinned boolean default false;
alter table messages add column if not exists pinned_at timestamp with time zone;
alter table messages add column if not exists pinned_by uuid references profiles(id);
alter table messages enable row level security;
create policy "Own convo messages" on messages for all using (exists (select 1 from conversations where id = conversation_id and auth.uid() = any(participants)));

-- Posts (Feed)
create table if not exists posts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id),
  group_id uuid references conversations(id),
  content text not null,
  image text,
  likes integer default 0,
  comment_count integer default 0,
  shares integer default 0,
  liked_by uuid[],
  created_at timestamp with time zone default current_timestamp
);

-- Wallets
create table if not exists wallets (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id),
  currency text not null,
  amount numeric default 0,
  updated_at timestamp with time zone default current_timestamp,
  unique(user_id, currency)
);

-- Transactions
create table if not exists transactions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id),
  type text not null,
  currency text not null,
  amount numeric not null,
  target_currency text,
  target_amount numeric,
  description text,
  status text default 'pending',
  created_at timestamp with time zone default current_timestamp
);

-- Friends / Contact Requests (NEW)
create type friend_status as enum ('pending', 'accepted', 'declined');
create table if not exists friends (
  id uuid primary key default uuid_generate_v4(),
  requester_id uuid not null references profiles(id) on delete cascade,
  target_id uuid not null references profiles(id) on delete cascade,
  status friend_status default 'pending',
  starred boolean default false,
  created_at timestamp with time zone default current_timestamp,
  updated_at timestamp with time zone default current_timestamp,
  unique(requester_id, target_id),
  unique(target_id, requester_id)
);
alter table friends enable row level security;

-- RLS Policies for friends
create policy "Own friend requests (sent)" on friends for all using (requester_id = auth.uid());
create policy "View incoming requests" on friends for select using (target_id = auth.uid());
create policy "View accepted friends bidirectional" on friends for select using (
  status = 'accepted' and (requester_id = auth.uid() or target_id = auth.uid())
);

-- Indexes for performance
create index if not exists idx_friends_requester on friends(requester_id);
create index if not exists idx_friends_target on friends(target_id);
create index if not exists idx_friends_status on friends(status);

-- RLS for posts/wallets/transactions
alter table posts enable row level security;
alter table wallets enable row level security;
alter table transactions enable row level security;

-- Realtime for messages/posts/friends (new requests)
alter publication supabase_realtime add table messages, posts, friends;

-- Note: Enable realtime for friends table in Dashboard

