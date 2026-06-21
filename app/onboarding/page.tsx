import { redirect } from "next/navigation";

import { OnboardingWizard } from "@/components/onboarding/wizard";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: vibes }, { data: locations }, { data: profile }] =
    await Promise.all([
      supabase.from("vibe_tags").select("id, name, slug").order("name"),
      supabase
        .from("locations")
        .select("id, city_name, country, slug, cover_image")
        .order("featured", { ascending: false })
        .order("city_name"),
      supabase
        .from("profiles")
        .select("username, avatar_url, favorite_vibes")
        .eq("id", user.id)
        .single(),
    ]);

  return (
    <OnboardingWizard
      userId={user.id}
      vibes={vibes ?? []}
      locations={locations ?? []}
      initialUsername={profile?.username ?? ""}
      initialAvatarUrl={profile?.avatar_url ?? null}
      initialVibes={profile?.favorite_vibes ?? []}
    />
  );
}
