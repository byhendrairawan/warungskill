// Logo WarungSkill: mangkuk dengan tiga batang naik (dapur + usaha yang tumbuh).
// Digambar langsung (SVG di dalam halaman) jadi tidak perlu mengunduh berkas gambar.
// Berkas ikon app (public/icon.svg, ikon-*.png, src/app/icon.svg, apple-icon.png, favicon.ico)
// memakai gambar yang sama; buat ulang dengan scripts/buat-ikon.mjs bila logo diubah.
import { useId } from "react";

export function LogoIkon({ size = 40, className }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2621C" />
          <stop offset="1" stopColor="#B8420A" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill={`url(#${id})`} />
      <rect x="164" y="170" width="48" height="90" rx="24" fill="#FFD866" />
      <rect x="232" y="128" width="48" height="132" rx="24" fill="#FFC23D" />
      <rect x="300" y="84" width="48" height="176" rx="24" fill="#FFAE1A" />
      <path d="M104 262h304a12 12 0 0 1 12 12c0 86-73 154-164 154S92 360 92 274a12 12 0 0 1 12-12z" fill="#FFFAF5" />
    </svg>
  );
}

/** Logo + nama. `terang` untuk latar gelap (menu samping). */
export function Logo({ size = 36, terang = false, className = "" }: { size?: number; terang?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoIkon size={size} className="shrink-0" />
      <span className={`text-xl font-extrabold tracking-tight ${terang ? "text-white" : "text-tinta"}`}>
        Warung<span className={terang ? "text-[#FFC23D]" : "text-brand-700"}>Skill</span>
      </span>
    </span>
  );
}
