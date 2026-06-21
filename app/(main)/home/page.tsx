import Link from "next/link";

import { Bell, ChevronDown } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let locationLabel = "the world";
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("home_location_id, locations:home_location_id (city_name)")
      .eq("id", user.id)
      .single<{
        home_location_id: string | null;
        locations: { city_name: string } | null;
      }>();
    if (profile?.locations?.city_name) {
      locationLabel = profile.locations.city_name;
    }
  }

  return (
    <div>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur-lg">
        <button className="flex items-center gap-1 text-left">
          <span className="flex flex-col leading-tight">
            <span className="text-xs text-muted-foreground">Exploring</span>
            <span className="flex items-center gap-1 text-base font-semibold">
              {locationLabel}
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </span>
          </span>
        </button>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" size="icon" aria-label="Notifications" asChild>
            <Link href="/notifications">
              <Bell className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </header>

      <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-2xl font-bold">You&apos;re all set 🎉</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Your feed for <span className="font-medium text-foreground">{locationLabel}</span>{" "}
          will appear here once the feed and posts are built (Phase 4).
        </p>
      </div>
    </div>
  );
}
