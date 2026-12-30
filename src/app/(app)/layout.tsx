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
        <div className="lg:px-2 xl:px-4">
          <div className="mx-auto min-h-dvh max-w-xl px-4 pb-32 print:pb-0 md:max-w-3xl lg:max-w-none lg:pb-16 xl:max-w-6xl 2xl:max-w-[86rem] min-[125rem]:max-w-[108rem]"><GalatAkun />{children}</div>
        </div>
      </GerbangLisensi>
      </PenyediaUmpan>
    </AuthProvider>
  );
}
