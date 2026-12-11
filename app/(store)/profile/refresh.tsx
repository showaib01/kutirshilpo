"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export default function Refresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 30000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
