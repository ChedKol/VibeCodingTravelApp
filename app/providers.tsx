"use client";

import * as React from "react";

import { GuestPromptProvider } from "@/components/guest-prompt";
import { ThemeProvider } from "@/components/theme-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <GuestPromptProvider>{children}</GuestPromptProvider>
    </ThemeProvider>
  );
}
