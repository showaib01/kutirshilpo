import { BrandLogo } from "./BrandLogo";
export default function ThemeLogo({ height = 44 }: { height?: number }) {
  return (
    <span className="theme-logo">
      <span className="logo-on-light"><BrandLogo height={height} caption={false} title="কুটিরশিল্প" /></span>
      <span className="logo-on-dark"><BrandLogo height={height} caption={false} theme="light" title="কুটিরশিল্প" /></span>
    </span>
  );
}
