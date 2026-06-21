"use client";

import * as React from "react";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
} from "@/components/ui/modal";

type GuestPromptContextValue = {
  /** Open the shared "Sign up to save places" prompt. */
  prompt: (message?: string) => void;
};

const GuestPromptContext = React.createContext<GuestPromptContextValue | null>(
  null,
);

const DEFAULT_MESSAGE = "Sign up to save places \u2728";

export function GuestPromptProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [message, setMessage] = React.useState(DEFAULT_MESSAGE);

  const prompt = React.useCallback((msg?: string) => {
    setMessage(msg ?? DEFAULT_MESSAGE);
    setOpen(true);
  }, []);

  const value = React.useMemo(() => ({ prompt }), [prompt]);

  return (
    <GuestPromptContext.Provider value={value}>
      {children}
      <Modal open={open} onOpenChange={setOpen}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{message}</ModalTitle>
            <ModalDescription>
              Create a free account to like, comment, save places, and build
              your travel wishlist.
            </ModalDescription>
          </ModalHeader>
          <div className="mt-2 flex flex-col gap-2">
            <Button asChild onClick={() => setOpen(false)}>
              <Link href="/register">Sign up</Link>
            </Button>
            <Button asChild variant="ghost" onClick={() => setOpen(false)}>
              <Link href="/login">I already have an account</Link>
            </Button>
          </div>
        </ModalContent>
      </Modal>
    </GuestPromptContext.Provider>
  );
}

export function useGuestPrompt() {
  const ctx = React.useContext(GuestPromptContext);
  if (!ctx) {
    throw new Error("useGuestPrompt must be used within GuestPromptProvider");
  }
  return ctx;
}
