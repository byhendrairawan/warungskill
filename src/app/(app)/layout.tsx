import { AuthProvider } from "@/components/AuthProvider";
import { BottomNav, SideNav } from "@/components/Nav";
import { LatarApp } from "@/components/LatarApp";
import { GerbangLisensi } from "@/components/GerbangLisensi";
import { GalatAkun } from "@/components/GalatAkun";
import { PenyediaUmpan } from "@/components/Umpan";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <PenyediaUmpan>
      <GerbangLisensi nav={<><BottomNav /><SideNav /><LatarApp /></>}>
        <div className="mx-auto min-h-dvh max-w-xl px-4 pb-32 md:max-w-2xl lg:max-w-3xl lg:pb-16 xl:max-w-4xl"><GalatAkun />{children}</div>
      </GerbangLisensi>
      </PenyediaUmpan>
    </AuthProvider>
  );
}
