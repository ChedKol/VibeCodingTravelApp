export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "user" | "admin";
export type PostStatus = "active" | "hidden";
export type NotificationType = "like" | "comment" | "save";
export type ReportStatus = "open" | "reviewed" | "dismissed";

type ProfileRow = {
  id: string;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  favorite_vibes: string[];
  home_location_id: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
};
type ProfileInsert = {
  id: string;
  username?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  favorite_vibes?: string[];
  home_location_id?: string | null;
  role?: UserRole;
  created_at?: string;
  updated_at?: string;
};

type LocationRow = {
  id: string;
  city_name: string;
  country: string;
  slug: string;
  cover_image: string | null;
  lat: number | null;
  lng: number | null;
  featured: boolean;
  created_at: string;
  updated_at: string;
};
type LocationInsert = {
  id?: string;
  city_name: string;
  country: string;
  slug: string;
  cover_image?: string | null;
  lat?: number | null;
  lng?: number | null;
  featured?: boolean;
  created_at?: string;
  updated_at?: string;
};

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};
type CategoryInsert = {
  id?: string;
  name: string;
  slug: string;
  created_at?: string;
};

type VibeTagRow = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};
type VibeTagInsert = {
  id?: string;
  name: string;
  slug: string;
  created_at?: string;
};

type PostRow = {
  id: string;
  user_id: string;
  location_id: string;
  category_id: string;
  title: string;
  description: string | null;
  image_url: string;
  likes_count: number;
  comments_count: number;
  saves_count: number;
  status: PostStatus;
  created_at: string;
  updated_at: string;
};
type PostInsert = {
  id?: string;
  user_id: string;
  location_id: string;
  category_id: string;
  title: string;
  description?: string | null;
  image_url: string;
  likes_count?: number;
  comments_count?: number;
  saves_count?: number;
  status?: PostStatus;
  created_at?: string;
  updated_at?: string;
};

type PostVibeRow = { post_id: string; vibe_tag_id: string };

type LikeRow = { user_id: string; post_id: string; created_at: string };
type LikeInsert = { user_id: string; post_id: string; created_at?: string };

type CommentRow = {
  id: string;
  user_id: string;
  post_id: string;
  content: string;
  created_at: string;
};
type CommentInsert = {
  id?: string;
  user_id: string;
  post_id: string;
  content: string;
  created_at?: string;
};

type SavedPostRow = { user_id: string; post_id: string; created_at: string };
type SavedPostInsert = {
  user_id: string;
  post_id: string;
  created_at?: string;
};

type FollowedLocationRow = {
  user_id: string;
  location_id: string;
  created_at: string;
};
type FollowedLocationInsert = {
  user_id: string;
  location_id: string;
  created_at?: string;
};

type NotificationRow = {
  id: string;
  recipient_user_id: string;
  actor_user_id: string;
  type: NotificationType;
  post_id: string | null;
  read: boolean;
  created_at: string;
};
type NotificationInsert = {
  id?: string;
  recipient_user_id: string;
  actor_user_id: string;
  type: NotificationType;
  post_id?: string | null;
  read?: boolean;
  created_at?: string;
};

type ReportRow = {
  id: string;
  reporter_user_id: string;
  post_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
};
type ReportInsert = {
  id?: string;
  reporter_user_id: string;
  post_id: string;
  reason: string;
  status?: ReportStatus;
  created_at?: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: ProfileInsert;
        Update: Partial<ProfileInsert>;
        Relationships: [];
      };
      locations: {
        Row: LocationRow;
        Insert: LocationInsert;
        Update: Partial<LocationInsert>;
        Relationships: [];
      };
      categories: {
        Row: CategoryRow;
        Insert: CategoryInsert;
        Update: Partial<CategoryInsert>;
        Relationships: [];
      };
      vibe_tags: {
        Row: VibeTagRow;
        Insert: VibeTagInsert;
        Update: Partial<VibeTagInsert>;
        Relationships: [];
      };
      posts: {
        Row: PostRow;
        Insert: PostInsert;
        Update: Partial<PostInsert>;
        Relationships: [];
      };
      post_vibes: {
        Row: PostVibeRow;
        Insert: PostVibeRow;
        Update: Partial<PostVibeRow>;
        Relationships: [];
      };
      likes: {
        Row: LikeRow;
        Insert: LikeInsert;
        Update: Partial<LikeInsert>;
        Relationships: [];
      };
      comments: {
        Row: CommentRow;
        Insert: CommentInsert;
        Update: Partial<CommentInsert>;
        Relationships: [];
      };
      saved_posts: {
        Row: SavedPostRow;
        Insert: SavedPostInsert;
        Update: Partial<SavedPostInsert>;
        Relationships: [];
      };
      followed_locations: {
        Row: FollowedLocationRow;
        Insert: FollowedLocationInsert;
        Update: Partial<FollowedLocationInsert>;
        Relationships: [];
      };
      notifications: {
        Row: NotificationRow;
        Insert: NotificationInsert;
        Update: Partial<NotificationInsert>;
        Relationships: [];
      };
      reports: {
        Row: ReportRow;
        Insert: ReportInsert;
        Update: Partial<ReportInsert>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
      post_status: PostStatus;
      notification_type: NotificationType;
      report_status: ReportStatus;
    };
    CompositeTypes: Record<never, never>;
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
