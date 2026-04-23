export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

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
      friends: {
        Row: {
          id: string
          requester_id: string
          target_id: string
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          requester_id: string
          target_id: string
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          requester_id?: string
          target_id?: string
          status?: string
          created_at?: string
          updated_at?: string
        }
      }
      groups: {
        Row: {
          id: string
          name: string
          description?: string | null
          avatar_url?: string | null
          member_count: number
          category?: string | null
          posts_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          avatar_url?: string | null
          member_count?: number
          category?: string | null
          posts_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          avatar_url?: string | null
          member_count?: number
          category?: string | null
          posts_count?: number
          created_at?: string
          updated_at?: string
        }
      }
      group_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          role: string
          joined_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          role?: string
          joined_at?: string
        }
        Update: {
          id?: string
          group_id?: string
          user_id?: string
          role?: string
          joined_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          from_user_id?: string | null
          type: string
          title: string
          content: string
          data: Json
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          from_user_id?: string | null
          type: string
          title: string
          content: string
          data?: Json
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          from_user_id?: string | null
          type?: string
          title?: string
          content?: string
          data?: Json
          is_read?: boolean
          created_at?: string
        }
      }
      conversations: {
        Row: {
          id: string
          name?: string | null
          group_name?: string | null
          group_avatar?: string | null
          group_description?: string | null
          participants: string[]
          is_group: boolean
          admin_ids?: string[] | null
          mute_notifications?: boolean | null
          pinned_message_ids?: string[] | null
          last_message?: string | null
          unread_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name?: string | null
          group_name?: string | null
          group_avatar?: string | null
          group_description?: string | null
          participants: string[]
          is_group: boolean
          admin_ids?: string[] | null
          mute_notifications?: boolean | null
          pinned_message_ids?: string[] | null
          last_message?: string | null
          unread_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string | null
          group_name?: string | null
          group_avatar?: string | null
          group_description?: string | null
          participants?: string[]
          is_group?: boolean
          admin_ids?: string[] | null
          mute_notifications?: boolean | null
          pinned_message_ids?: string[] | null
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
          thread_id?: string | null
          parent_id?: string | null
          reactions?: Json | null
          media_url?: string | null
          is_pinned?: boolean | null
          pinned_at?: string | null
          pinned_by?: string | null
          delivered_at?: string | null
          read_at?: string | null
          is_deleted?: boolean | null
          edited_at?: string | null
          mini_app_id?: string | null
          mini_app_data?: Json | null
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
          is_pinned?: boolean | null
          pinned_at?: string | null
          pinned_by?: string | null
          delivered_at?: string | null
          read_at?: string | null
          is_deleted?: boolean | null
          edited_at?: string | null
          mini_app_id?: string | null
          mini_app_data?: Json | null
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
          is_pinned?: boolean | null
          pinned_at?: string | null
          pinned_by?: string | null
          delivered_at?: string | null
          read_at?: string | null
          is_deleted?: boolean | null
          edited_at?: string | null
          mini_app_id?: string | null
          mini_app_data?: Json | null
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
      miniapp_instances: {
        Row: {
          id: string
          conversation_id: string
          type: string
          data: Json
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          type: string
          data: Json
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          type?: string
          data?: Json
          created_by?: string
          created_at?: string
          updated_at?: string
        }
      }
      posts_comments: {
        Row: {
          id: string
          post_id: string
          user_id: string
          content: string
          type: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          content: string
          type?: string
          created_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          content?: string
          type?: string
          created_at?: string
        }
      }
      stories: {
        Row: {
          id: string
          user_id: string
          image_url: string
          caption?: string | null
          created_at: string
          expires_at: string
        }
        Insert: {
          id?: string
          user_id: string
          image_url: string
          caption?: string | null
          created_at?: string
          expires_at: string
        }
        Update: {
          id?: string
          user_id?: string
          image_url?: string
          caption?: string | null
          created_at?: string
          expires_at?: string
        }
      }
      group_stories: {
        Row: {
          id: string
          conversation_id: string
          user_id: string
          image_url: string
          caption?: string | null
          created_at: string
          expires_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          user_id: string
          image_url: string
          caption?: string | null
          created_at?: string
          expires_at: string
        }
        Update: {
          id?: string
          conversation_id?: string
          user_id?: string
          image_url?: string
          caption?: string | null
          created_at?: string
          expires_at?: string
        }
      }
    }
  }
}

// export type { Database }

