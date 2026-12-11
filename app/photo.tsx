"use client";
import { safeImage } from "@/lib/images";
import { useEffect, useRef, useState } from "react";
export default function Photo({ src, alt }: { src: string; alt: string }) {
  const [state, setState] = useState("loading");
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const i = ref.current;
    setState(i?.complete ? (i.naturalWidth ? "ok" : "error") : "loading");
  }, [src]);
  if (!src || !safeImage(src)) return <div className="photo">No photo</div>;
  return (
    <div>
      {state !== "ok" && (
        <div className="photo">
          {state === "error" ? "Photo did not load" : "Loading…"}
        </div>
      )}
      <img
        ref={ref}
        key={src}
        className="photo"
        style={{ display: state === "ok" ? "block" : "none" }}
        src={src}
        alt={alt}
        onLoad={() => setState("ok")}
        onError={() => setState("error")}
      />
    </div>
  );
}
