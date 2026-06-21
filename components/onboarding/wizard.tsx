"use client";

import * as React from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";

import imageCompression from "browser-image-compression";
import { Camera, Check, Loader2, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Tag } from "@/components/ui/tag";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

type Vibe = { id: string; name: string; slug: string };
type Location = {
  id: string;
  city_name: string;
  country: string;
  slug: string;
  cover_image: string | null;
};

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const STEP_LABELS = ["Username", "Photo", "Vibes", "Locations"];

export function OnboardingWizard({
  userId,
  vibes,
  locations,
  initialUsername,
  initialAvatarUrl,
  initialVibes,
}: {
  userId: string;
  vibes: Vibe[];
  locations: Location[];
  initialUsername: string;
  initialAvatarUrl: string | null;
  initialVibes: string[];
}) {
  const router = useRouter();
  const supabase = React.useMemo(() => createClient(), []);

  const [step, setStep] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Step 0: username
  const [username, setUsername] = React.useState(initialUsername);

  // Step 1: avatar
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(
    initialAvatarUrl,
  );
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  // Step 2: vibes
  const [selectedVibes, setSelectedVibes] = React.useState<string[]>(
    initialVibes,
  );

  // Step 3: locations
  const [selectedLocations, setSelectedLocations] = React.useState<string[]>(
    [],
  );

  function toggle(list: string[], id: string) {
    return list.includes(id)
      ? list.filter((x) => x !== id)
      : [...list, id];
  }

  async function handleAvatarChange(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.4,
        maxWidthOrHeight: 512,
        useWebWorker: true,
      });
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${userId}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, compressed, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      setAvatarUrl(data.publicUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload image.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function next() {
    setError(null);

    if (step === 0) {
      const value = username.trim().toLowerCase();
      if (!USERNAME_RE.test(value)) {
        setError(
          "Username must be 3-20 characters: lowercase letters, numbers, or _.",
        );
        return;
      }
      setBusy(true);
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", value)
        .neq("id", userId)
        .maybeSingle();
      setBusy(false);
      if (existing) {
        setError("That username is taken. Try another.");
        return;
      }
      setUsername(value);
      setStep(1);
      return;
    }

    if (step === 1) {
      setStep(2);
      return;
    }

    if (step === 2) {
      setStep(3);
      return;
    }

    // step === 3: finish (locations mandatory)
    if (selectedLocations.length === 0) {
      setError("Pick at least one location to seed your feed.");
      return;
    }

    setBusy(true);
    try {
      const homeLocationId = selectedLocations[0];
      const { error: pErr } = await supabase
        .from("profiles")
        .update({
          username,
          avatar_url: avatarUrl,
          favorite_vibes: selectedVibes,
          home_location_id: homeLocationId,
        })
        .eq("id", userId);
      if (pErr) throw pErr;

      const { error: fErr } = await supabase
        .from("followed_locations")
        .upsert(
          selectedLocations.map((location_id) => ({
            user_id: userId,
            location_id,
          })),
          { onConflict: "user_id,location_id" },
        );
      if (fErr) throw fErr;

      router.push("/home");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not finish setup.",
      );
      setBusy(false);
    }
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 py-8">
      {/* Progress */}
      <div className="mb-8 flex items-center gap-2">
        {STEP_LABELS.map((label, i) => (
          <div key={label} className="flex flex-1 flex-col gap-1">
            <div
              className={cn(
                "h-1.5 rounded-full transition-colors",
                i <= step ? "bg-primary" : "bg-border",
              )}
            />
            <span
              className={cn(
                "text-[10px]",
                i <= step ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
          </div>
        ))}
      </div>

      <div className="flex-1">
        {step === 0 && (
          <div className="space-y-4">
            <header className="space-y-1">
              <h1 className="text-2xl font-bold">Choose a username</h1>
              <p className="text-sm text-muted-foreground">
                This is how other travelers will find you.
              </p>
            </header>
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <div className="flex items-center rounded-xl border border-input bg-background pl-4">
                <span className="text-muted-foreground">@</span>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="wanderlust"
                  className="border-0 focus-visible:ring-0"
                  autoCapitalize="none"
                  autoCorrect="off"
                />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <header className="space-y-1">
              <h1 className="text-2xl font-bold">Add a profile photo</h1>
              <p className="text-sm text-muted-foreground">
                Optional, but it helps people recognize you.
              </p>
            </header>
            <div className="flex flex-col items-center gap-4">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-secondary"
              >
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt="Avatar preview"
                    fill
                    className="object-cover"
                    sizes="128px"
                  />
                ) : (
                  <Camera className="h-8 w-8 text-muted-foreground" />
                )}
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <Loader2 className="h-6 w-6 animate-spin text-white" />
                  </div>
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                {avatarUrl ? "Change photo" : "Upload photo"}
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <header className="space-y-1">
              <h1 className="text-2xl font-bold">Pick your vibes</h1>
              <p className="text-sm text-muted-foreground">
                We&apos;ll tune your discoveries to what you love.
              </p>
            </header>
            <div className="flex flex-wrap gap-2">
              {vibes.map((vibe) => {
                const active = selectedVibes.includes(vibe.id);
                return (
                  <Tag
                    key={vibe.id}
                    role="button"
                    tabIndex={0}
                    interactive
                    selected={active}
                    variant={active ? "primary" : "default"}
                    onClick={() =>
                      setSelectedVibes((p) => toggle(p, vibe.id))
                    }
                    className="px-4 py-2 text-sm"
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {vibe.name}
                  </Tag>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <header className="space-y-1">
              <h1 className="text-2xl font-bold">Where to next?</h1>
              <p className="text-sm text-muted-foreground">
                Pick locations you&apos;re curious about. This seeds your feed —
                your first pick becomes your home base.
              </p>
            </header>
            <div className="grid grid-cols-2 gap-3">
              {locations.map((loc) => {
                const active = selectedLocations.includes(loc.id);
                const isHome = active && selectedLocations[0] === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() =>
                      setSelectedLocations((p) => toggle(p, loc.id))
                    }
                    className={cn(
                      "relative flex h-28 flex-col justify-end overflow-hidden rounded-2xl border p-3 text-left transition-all",
                      active
                        ? "border-primary ring-2 ring-primary"
                        : "border-border",
                    )}
                  >
                    {loc.cover_image && (
                      <Image
                        src={loc.cover_image}
                        alt={loc.city_name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 50vw, 200px"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/10" />
                    <div className="relative">
                      <p className="flex items-center gap-1 text-sm font-semibold text-white">
                        <MapPin className="h-3.5 w-3.5" />
                        {loc.city_name}
                      </p>
                      <p className="text-xs text-white/70">{loc.country}</p>
                    </div>
                    {isHome && (
                      <span className="absolute right-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                        Home
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error ? (
          <p className="mt-4 text-sm text-destructive">{error}</p>
        ) : null}
      </div>

      <div className="mt-6 flex items-center gap-3">
        {step > 0 && (
          <Button variant="ghost" onClick={back} disabled={busy}>
            Back
          </Button>
        )}
        <Button className="flex-1" onClick={next} disabled={busy || uploading}>
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : step === 3 ? (
            "Finish"
          ) : (
            "Continue"
          )}
        </Button>
      </div>
    </main>
  );
}
