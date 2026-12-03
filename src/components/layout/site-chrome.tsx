"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

type SiteChromeProps = {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
  auxiliary?: ReactNode;
};

export default function SiteChrome({
  children,
  header,
  footer,
  auxiliary,
}: SiteChromeProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const showSiteChrome =
    !isAdminRoute && pathname !== "/login" && pathname !== "/register";

  return (
    <>
      {showSiteChrome && header}
      {isAdminRoute ? (
        <div className="swagat-admin">{children}</div>
      ) : (
        children
      )}
      {showSiteChrome && footer}
      {!isAdminRoute && auxiliary}
    </>
  );
}
