"use client";

import { logoText } from "@/utils/media_files";
import "../styles/splash.css";
import Image from "next/image";

export function SplashScreen() {
  return (
    <div className="splash-container" role="status" aria-live="polite">
      <Image src={logoText} alt="FundsU Logo" width={160} height={54} className="splash-text" priority />
      <div className="splash-spinner" aria-hidden="true" />
      <p className="splash-caption">Loading FundsU…</p>
    </div>
  );
}
