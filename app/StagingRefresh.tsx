"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function StagingRefresh() {
  const router = useRouter();
  useEffect(() => {
    let version = "";
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      try {
        const res = await fetch("/api/staging-version", { cache: "no-store" });
        if (!res.ok) return;
        const current = await res.text();
        if (!stopped && version && version !== current) router.refresh();
        version = current;
      } catch {
        // Локальный сервер может перезапускаться.
      } finally {
        if (!stopped) timer = setTimeout(check, 2000);
      }
    }
    void check();
    return () => { stopped = true; clearTimeout(timer); };
  }, [router]);
  return null;
}
