// Template dibuat ulang setiap pindah halaman, jadi isinya muncul dengan animasi lembut.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="halaman-muncul">{children}</div>;
}
