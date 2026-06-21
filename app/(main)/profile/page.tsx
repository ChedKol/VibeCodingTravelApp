import { redirect } from "next/navigation";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/welcome");
}

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, avatar_url, bio, favorite_vibes")
    .eq("id", user.id)
    .single();

  const { count: postsCount } = await supabase
    .from("posts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { count: followedCount } = await supabase
    .from("followed_locations")
    .select("location_id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const username = profile?.username ?? "traveler";

  return (
    <div className="px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Profile</h1>
        <ThemeToggle />
      </div>

      <div className="flex flex-col items-center gap-3 text-center">
        <Avatar className="h-24 w-24">
          {profile?.avatar_url ? (
            <AvatarImage src={profile.avatar_url} alt={username} />
          ) : null}
          <AvatarFallback className="text-2xl">
            {username.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-xl font-bold">@{username}</h2>
          {profile?.bio ? (
            <p className="mt-1 text-sm text-muted-foreground">{profile.bio}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="flex flex-col items-center p-4">
            <span className="text-xl font-bold">{postsCount ?? 0}</span>
            <span className="text-xs text-muted-foreground">Posts</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center p-4">
            <span className="text-xl font-bold">0</span>
            <span className="text-xs text-muted-foreground">Cities</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center p-4">
            <span className="text-xl font-bold">{followedCount ?? 0}</span>
            <span className="text-xs text-muted-foreground">Following</span>
          </CardContent>
        </Card>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Full profile, badges, and post grid arrive in later phases.
      </p>

      <form action={signOut} className="mt-8">
        <Button type="submit" variant="outline" className="w-full">
          Sign out
        </Button>
      </form>
    </div>
  );
}
