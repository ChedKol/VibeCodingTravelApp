import { Construction } from "lucide-react";

export function ComingSoon({
  title,
  phase,
}: {
  title: string;
  phase: string;
}) {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
        <Construction className="h-7 w-7 text-primary" />
      </div>
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="max-w-xs text-sm text-muted-foreground">
        This screen is part of {phase} and isn&apos;t built yet. The foundation
        and your account are ready.
      </p>
    </div>
  );
}
