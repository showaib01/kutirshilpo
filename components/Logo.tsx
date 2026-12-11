import { Tiro_Bangla } from "next/font/google";

const tiro = Tiro_Bangla({
  subsets: ["bengali", "latin"],
  weight: "400",
  display: "swap",
});

const P = {
  full: { a: "#1B4332", b: "#C86D51" },
  mono: { a: "#18261E", b: "#18261E" },
  inverted: { a: "#F9F6F0", b: "#F9F6F0" },
};

export function Emblem({
  variant = "full",
  size = 40,
}: {
  variant?: keyof typeof P;
  size?: number;
}) {
  const { a, b } = P[variant];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <g fill="none" stroke={a} strokeWidth="3" strokeLinecap="round">
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <ellipse
            key={k}
            cx="32"
            cy="18"
            rx="7"
            ry="13"
            transform={`rotate(${k * 60} 32 32)`}
          />
        ))}
      </g>
      <circle cx="32" cy="32" r="4.2" fill={b} />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle
          key={k}
          cx="32"
          cy="4.5"
          r="2"
          fill={b}
          transform={`rotate(${30 + k * 60} 32 32)`}
        />
      ))}
    </svg>
  );
}

export default function Logo({
  variant = "full",
  layout = "horizontal",
  height = 40,
}: {
  variant?: keyof typeof P;
  layout?: "horizontal" | "stacked";
  height?: number;
}) {
  const { a, b } = P[variant];
  const cap = {
    fontFamily: "Helvetica, Arial, sans-serif",
    fontWeight: 500,
    letterSpacing: 1.9,
    fontSize: 8.5,
  };
  if (layout === "stacked") {
    return (
      <svg viewBox="0 0 300 200" height={height} role="img" aria-label="কুটিরশিল্প">
        <g transform="translate(106 0) scale(1.4)">
          <Emblem size={64} variant={variant} />
        </g>
        <text
          x="150"
          y="140"
          textAnchor="middle"
          fontSize="46"
          fill={a}
          className={tiro.className}
        >
          কুটিরশিল্প
        </text>
        <text x="150" y="170" textAnchor="middle" fill={a} style={cap}>
          KUTIRSHILPO <tspan fill={b}>•</tspan> HANDCRAFTED CROCHET
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 350 72" height={height} role="img" aria-label="কুটিরশিল্প">
      <Emblem size={64} variant={variant} />
      <text
        x="84"
        y="44"
        fontSize="42"
        fill={a}
        className={tiro.className}
      >
        কুটিরশিল্প
      </text>
      <text x="86" y="64" fill={a} style={cap}>
        KUTIRSHILPO <tspan fill={b}>•</tspan> HANDCRAFTED CROCHET
      </text>
    </svg>
  );
}
