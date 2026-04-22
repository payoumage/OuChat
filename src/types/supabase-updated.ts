export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type FriendStatus = 'pending' | 'accepted' | 'declined';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          name: string
          username?: string | null
          avatar_url?: string | null
          bio?: string | null
          followers: number
          following: number
          is_online: boolean
          joined_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          username?: string | null
          avatar_url?: string | null
          bio?: string | null
          followers?: number
          following?: number
          is_online?: boolean
          joined_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          username?: string | null
          avatar_url?: string | null
          bio?: string | null
          followers?: number
          following?: number
          is_online?: boolean
          joined_at?: string
          updated_at?: string
        }
      }
      conversations: {
        Row: {
          id: string
          name?: string | null
          participants: string[]
          is_group: boolean
          last_message?: string | null
          unread_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name?: string | null
          participants: string[]
          is_group: boolean
          last_message?: string | null
          unread_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string | null
          participants?: string[]
          is_group?: boolean
          last_message?: string | null
          unread_count?: number
          created_at?: string
          updated_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          user_id: string
          content: string
          type?: string | null
          status: string
          reply_to_id?: string | null
          reactions?: Json | null
          media_url?: string | null
          created_at: string
          updated_at?: string | null
        }
        Insert: {
          id?: string
          conversation_id: string
          user_id: string
          content: string
          type?: string | null
          status?: string
          reply_to_id?: string | null
          reactions?: Json | null
          media_url?: string | null
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          conversation_id?: string
          user_id?: string
          content?: string
          type?: string | null
          status?: string
          reply_to_id?: string | null
          reactions?: Json | null
          media_url?: string | null
          created_at?: string
          updated_at?: string | null
        }
      }
      posts: {
        Row: {
          id: string
          user_id: string
          group_id?: string | null
          content: string
          image?: string | null
          likes: number
          comment_count: number
          shares: number
          liked_by: string[]
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          group_id?: string | null
          content: string
          image?: string | null
          likes?: number
          comment_count?: number
          shares?: number
          liked_by?: string[]
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          group_id?: string | null
          content?: string
          image?: string | null
          likes?: number
          comment_count?: number
          shares?: number
          liked_by?: string[]
          created_at?: string
        }
      }
      wallets: {
        Row: {
          id: string
          user_id: string
          currency: string
          amount: number
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          currency: string
          amount: number
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          currency?: string
          amount?: number
          updated_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          user_id: string
          type: string
          currency: string
          amount: number
          target_currency?: string | null
          target_amount?: number | null
          description?: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          currency: string
          amount: number
          target_currency?: string | null
          target_amount?: number | null
          description?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          currency?: string
          amount?: number
          target_currency?: string | null
          target_amount?: number | null
          description?: string | null
          status?: string
          created_at?: string
        }
      }
      friends: {
        Row: {
          id: string
          requester_id: string
          target_id: string
          status: FriendStatus
          starred: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          requester_id: string
          target_id: string
          status?: FriendStatus
          starred?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          requester_id?: string
          target_id?: string
          status?: FriendStatus
          starred?: boolean
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}

// export type { Database }
export type FriendRow = Database['public']['Tables']['friends']['Row']
export type ProfileRow = Database['public']['Tables']['profiles']['Row']

