import { AuthProvider } from "@/components/AuthProvider";
import { BottomNav } from "@/components/Nav";
import { LatarApp } from "@/components/LatarApp";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <div className="mx-auto min-h-dvh max-w-xl px-4 pb-32">{children}</div>
      <BottomNav />
      <LatarApp />
    </AuthProvider>
  );
}
