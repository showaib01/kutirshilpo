const art = new Set(
  [
    "nakshi-kantha",
    "terracotta-jug",
    "jute-basket",
    "bamboo-lamp",
    "tangail-saree",
    "brass-bowl",
  ].map((s) => "/art/" + s + ".svg"),
);
export function safeImage(value: string) {
  if (art.has(value)) return true;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      ["i.postimg.cc", "postimg.cc"].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port
    );
  } catch {
    return false;
  }
}
export function images(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((s): s is string => typeof s === "string" && safeImage(s))
    : [];
}
