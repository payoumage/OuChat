-- Enable RLS and pg_cron for all tables after creation
-- Run this in Supabase SQL Editor
-- 1. Profiles table (essential for auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  username TEXT UNIQUE,
  avatar_url TEXT,
  cover_url TEXT,
  bio TEXT DEFAULT '',
  followers INTEGER DEFAULT 0,
  following INTEGER DEFAULT 0,
  is_online BOOLEAN DEFAULT false,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_select ON public.profiles FOR
SELECT USING (true);
CREATE POLICY profiles_own ON public.profiles FOR ALL USING (auth.uid() = id);
-- Trigger: Create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER AS $$ BEGIN
INSERT INTO public.profiles (id, name, username, avatar_url, bio)
VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      split_part(NEW.email, '@', 1)
    ),
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      lower(substring(NEW.email for 8)) || '_' || encode(gen_random_bytes(4), 'hex')
    ),
    NEW.raw_user_meta_data->>'avatar_url',
    ''
  );
RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE TRIGGER on_auth_user_created
AFTER
INSERT ON auth.users FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
-- 2. Friends/Contacts table
CREATE TABLE IF NOT EXISTS public.friends (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  requester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (
    status IN ('pending', 'accepted', 'declined', 'blocked')
  ),
  starred BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(requester_id, target_id)
);
ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
CREATE POLICY friends_select ON public.friends FOR
SELECT USING (true);
CREATE POLICY friends_own ON public.friends FOR ALL USING (
  auth.uid() = requester_id
  OR auth.uid() = target_id
);
-- 3. Wallet balances
CREATE TABLE IF NOT EXISTS public.wallet_balances (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'BDT', 'CNY')),
  amount DECIMAL(15, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, currency)
);
ALTER TABLE public.wallet_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallet_balances_own ON public.wallet_balances FOR ALL USING (auth.uid() = user_id);
-- 4. Transactions (basic)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  currency TEXT NOT NULL,
  amount DECIMAL(15, 2) NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY transactions_own ON public.transactions FOR ALL USING (auth.uid() = user_id);
-- 5. Conversations & Messages (core chat)
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  participants UUID [] NOT NULL,
  is_group BOOLEAN DEFAULT false,
  admin_ids UUID [],
  mute_notifications UUID [],
  last_message TEXT,
  unread_count INTEGER DEFAULT 0,
  pinned_message_ids UUID [],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() DEFAULT NOW()
);
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY conv_select ON public.conversations FOR
SELECT USING (auth.uid() = ANY(participants));
CREATE POLICY conv_update ON public.conversations FOR
UPDATE USING (auth.uid() = ANY(participants));
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read')),
  type TEXT DEFAULT 'text' CHECK (type IN ('text', 'image', 'file', 'system')),
  reply_to_id UUID REFERENCES public.messages(id),
  reactions JSONB DEFAULT '{}',
  is_edited BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY msg_select ON public.messages FOR
SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.conversations
      WHERE id = messages.conversation_id
        AND auth.uid() = ANY(participants)
    )
  );
CREATE POLICY msg_own_insert ON public.messages FOR
INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.conversations
      WHERE id = messages.conversation_id
        AND auth.uid() = ANY(participants)
    )
  );
-- Indexes for performance
CREATE INDEX idx_messages_conversation ON public.messages (conversation_id, created_at DESC);
CREATE INDEX idx_messages_user ON public.messages (user_id);
CREATE INDEX idx_conv_participants ON public.conversations USING GIN (participants);
-- 6. Posts/Feed (basic)
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  image TEXT,
  likes INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  liked_by UUID [],
  group_id UUID REFERENCES public.groups(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY posts_public ON public.posts FOR
SELECT USING (true);
CREATE POLICY posts_own ON public.posts FOR
UPDATE USING (auth.uid() = user_id);
-- 7. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notif_own ON public.notifications FOR ALL USING (auth.uid() = user_id);
-- 8. Groups (basic)
CREATE TABLE IF NOT EXISTS public.groups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  avatar_url TEXT,
  creator_id UUID REFERENCES auth.users(id),
  member_count INTEGER DEFAULT 0,
  posts_count INTEGER DEFAULT 0,
  is_private BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.group_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY groups_public ON public.groups FOR
SELECT USING (true);
-- Enable realtime
ALTER PUBLICATION supabase_realtime
ADD TABLE public.messages,
  public.conversations;
-- 9. Settings tables
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  primary_currency TEXT DEFAULT 'USD',
  language TEXT DEFAULT 'en',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY preferences_own ON public.user_preferences FOR ALL USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.privacy_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  show_online_status BOOLEAN DEFAULT true,
  show_last_seen BOOLEAN DEFAULT true,
  allow_friend_requests BOOLEAN DEFAULT true,
  profile_visible BOOLEAN DEFAULT true,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.privacy_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY privacy_own ON public.privacy_settings FOR ALL USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.notification_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  push_enabled BOOLEAN DEFAULT true,
  email_enabled BOOLEAN DEFAULT true,
  message_preview BOOLEAN DEFAULT true,
  sound_enabled BOOLEAN DEFAULT true,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY notification_own ON public.notification_settings FOR ALL USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.appearance_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme TEXT DEFAULT 'dark',
  compact_mode BOOLEAN DEFAULT false,
  animations_enabled BOOLEAN DEFAULT true,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.appearance_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY appearance_own ON public.appearance_settings FOR ALL USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.security_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  two_factor_enabled BOOLEAN DEFAULT false,
  pin_enabled BOOLEAN DEFAULT false,
  biometric_enabled BOOLEAN DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.security_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY security_own ON public.security_settings FOR ALL USING (auth.uid() = user_id);

-- RPC functions for wallet (if needed)
CREATE OR REPLACE FUNCTION increment_group_members(group_id UUID) RETURNS VOID AS $$
UPDATE public.groups
SET member_count = member_count + 1
WHERE id = group_id;
$$ LANGUAGE sql;
CREATE OR REPLACE FUNCTION decrement_group_members(group_id UUID) RETURNS VOID AS $$
UPDATE public.groups
SET member_count = member_count - 1
WHERE id = group_id;
$$ LANGUAGE sql;
-- 9. Stories
CREATE TABLE IF NOT EXISTS public.stories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY stories_public ON public.stories FOR
SELECT USING (true);
-- 10. Comments
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY comments_public ON public.comments FOR
SELECT USING (true);
CREATE POLICY comments_own ON public.comments FOR ALL USING (auth.uid() = user_id);
-- 11. Events (Discover tab)
CREATE TABLE IF NOT EXISTS public.events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  date TEXT,
  category TEXT,
  attendees INTEGER DEFAULT 0,
  image TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY events_public ON public.events FOR
SELECT USING (true);
-- 12. Vibe Rooms (drop-in audio)
CREATE TABLE IF NOT EXISTS public.vibe_rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.vibe_room_participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.vibe_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);
ALTER TABLE public.vibe_rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY vibe_rooms_select ON public.vibe_rooms FOR
SELECT USING (true);
ALTER TABLE public.vibe_room_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY vibe_room_parts_select ON public.vibe_room_participants FOR
SELECT USING (true);
-- 13. Group Stories (24h collaborative stories)
CREATE TABLE IF NOT EXISTS public.group_stories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  caption TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.group_stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY group_stories_select ON public.group_stories FOR
SELECT USING (true);
-- 14. Mini-App Instances
CREATE TABLE IF NOT EXISTS public.miniapp_instances (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('poll', 'todo', 'chess', 'game')),
  data JSONB DEFAULT '{}',
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.miniapp_instances ENABLE ROW LEVEL SECURITY;
CREATE POLICY miniapps_select ON public.miniapp_instances FOR
SELECT USING (true);
CREATE POLICY miniapps_insert ON public.miniapp_instances FOR
INSERT WITH CHECK (auth.uid() = created_by);
-- Update messages table to support additional features
ALTER TABLE public.messages
ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS pinned_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS media_url TEXT,
  ADD COLUMN IF NOT EXISTS mini_app_id UUID,
  ADD COLUMN IF NOT EXISTS mini_app_data JSONB,
  ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.messages(id);
-- Update messages type constraint to support more types
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_type_check;
ALTER TABLE public.messages
ADD CONSTRAINT messages_type_check CHECK (
    type IN (
      'text',
      'image',
      'voice',
      'video',
      'file',
      'redpacket',
      'payment',
      'sticker',
      'miniapp',
      'system'
    )
  );
-- Update conversations table
ALTER TABLE public.conversations
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT;
-- Additional RPC functions
CREATE OR REPLACE FUNCTION increment_post_comments(post_id UUID) RETURNS VOID AS $$
UPDATE public.posts
SET comment_count = comment_count + 1
WHERE id = post_id;
$$ LANGUAGE sql;
CREATE OR REPLACE FUNCTION increment_event_attendees(event_id UUID) RETURNS VOID AS $$
UPDATE public.events
SET attendees = attendees + 1
WHERE id = event_id;
$$ LANGUAGE sql;
-- Enable realtime for new tables
ALTER PUBLICATION supabase_realtime
ADD TABLE public.group_stories,
  public.miniapp_instances,
  public.events,
  public.stories;
-- Insert initial data (optional)
INSERT INTO public.profiles (id, name, username, avatar_url)
SELECT id,
  'Demo User',
  'demo_' || id,
  'https://api.dicebear.com/7.x/avataaars/svg?seed=' || id
FROM auth.users ON CONFLICT (id) DO NOTHING;
-- Insert sample events
INSERT INTO public.events (
    title,
    description,
    location,
    date,
    category,
    attendees,
    image
  )
VALUES (
    'Tech Meetup Dhaka',
    'Monthly tech community gathering',
    'Dhaka, Bangladesh',
    '2024-12-15',
    'Technology',
    120,
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80'
  ),
  (
    'Crypto Trading Workshop',
    'Learn crypto trading basics',
    'Online',
    '2024-12-20',
    'Technology',
    85,
    'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&q=80'
  ),
  (
    'Business Networking Night',
    'Connect with entrepreneurs',
    'Dhaka, Bangladesh',
    '2024-12-18',
    'Business',
    200,
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&q=80'
  ) ON CONFLICT DO NOTHING;