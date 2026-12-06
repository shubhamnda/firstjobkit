import Link from "next/link";
import { SITE } from "@/lib/site";

/** Three rising rungs: the first step up. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo__mark">
      <rect x="2" y="18" width="8" height="12" rx="3" fill="#ff6a4d" />
      <rect x="12" y="11" width="8" height="19" rx="3" fill="#d4f25a" />
      <rect x="22" y="3" width="8" height="27" rx="3" fill="#3d7bff" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label={`${SITE.name} home`}>
      <LogoMark />
      <span className="logo__word">{SITE.name}</span>
    </Link>
  );
}
