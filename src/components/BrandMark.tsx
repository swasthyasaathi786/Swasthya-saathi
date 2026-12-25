import { BRAND } from "../config/brand";

type BrandMarkProps = {
  showTagline?: boolean;
  className?: string;
  imgClassName?: string;
};

export function BrandMark({
  showTagline = false,
  className = "",
  imgClassName = "h-10 w-auto object-contain",
}: BrandMarkProps) {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <img src={BRAND.logoSrc} alt={BRAND.logoAlt} className={imgClassName} />
      {showTagline && (
        <span className="text-xs text-slate-300 leading-tight">
          {BRAND.tagline}
        </span>
      )}
    </div>
  );
}
