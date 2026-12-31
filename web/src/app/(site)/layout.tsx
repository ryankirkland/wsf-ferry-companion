import { SideNav } from "@/components/nav/SideNav";

// Reading pages add a desktop rail alongside the shared navigation.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SideNav />
      {children}
    </>
  );
}
