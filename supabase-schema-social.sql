-- Add tables for social features

-- Spatial Vibe Rooms (Audio Sessions)
create table if not exists vibe_rooms (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references conversations(id) on delete cascade,
  creator_id uuid references profiles(id) on delete cascade,
  is_active boolean default true,
  created_at timestamp with time zone default current_timestamp,
  unique(conversation_id) -- Only one active room per chat
);

-- Vibe Room Participants
create table if not exists vibe_room_participants (
  id uuid primary key default uuid_generate_v4(),
  room_id uuid references vibe_rooms(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  joined_at timestamp with time zone default current_timestamp,
  unique(room_id, user_id)
);

-- Collaborative Shared Stories (Group Stories)
create table if not exists group_stories (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references conversations(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  media_url text not null,
  caption text,
  expires_at timestamp with time zone default (current_timestamp + interval '24 hours'),
  created_at timestamp with time zone default current_timestamp
);

-- Mini-App Instances (State for Polls, To-Dos, etc. inside chat)
create table if not exists miniapp_instances (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references conversations(id) on delete cascade,
  type text not null, -- 'poll', 'todo', 'chess'
  data jsonb default '{}',
  created_by uuid references profiles(id) on delete cascade,
  created_at timestamp with time zone default current_timestamp,
  updated_at timestamp with time zone default current_timestamp
);

-- Enable Realtime
alter publication supabase_realtime add table vibe_rooms, vibe_room_participants, group_stories, miniapp_instances;

-- RLS
alter table vibe_rooms enable row level security;
alter table vibe_room_participants enable row level security;
alter table group_stories enable row level security;
alter table miniapp_instances enable row level security;

create policy "Users can see rooms in their conversations" on vibe_rooms
  for select using (
    exists (
      select 1 from conversations c 
      where c.id = vibe_rooms.conversation_id 
      and auth.uid() = any(c.participants)
    )
  );

create policy "Users can see group stories in their conversations" on group_stories
  for select using (
    exists (
      select 1 from conversations c 
      where c.id = group_stories.conversation_id 
      and auth.uid() = any(c.participants)
    )
  );

create policy "Users can see miniapps in their conversations" on miniapp_instances
  for select using (
    exists (
      select 1 from conversations c 
      where c.id = miniapp_instances.conversation_id 
      and auth.uid() = any(c.participants)
    )
  );
