"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useAuth } from "@/features/auth/auth-context";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

const titles: Record<string, string> = {
  "/app": "Dashboard",
  "/app/diary": "Court diary",
  "/app/intake": "Matter intake",
  "/app/cases": "Cases",
  "/app/clients": "Clients",
  "/app/documents": "Document vault",
  "/app/tasks": "Tasks",
  "/app/billing": "Fees & billing",
  "/app/ops": "Junior ops KPIs",
  "/app/staff": "Users",
  "/app/reports": "Reports",
  "/app/audit": "Audit log",
  "/app/firms": "Firms",
  "/app/master": "Master data",
  "/app/portal": "Client portal",
  "/app/notifications": "Notifications",
  "/app/profile": "Profile",
  "/app/search": "Search",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (!loading && user?.must_change_password && pathname !== "/app/profile") {
      router.replace("/app/profile?force=1");
    }
  }, [user, loading, router, pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-muted-foreground">
        Loading…
      </div>
    );
  }

  const title =
    Object.entries(titles).find(([k]) => pathname === k || (k !== "/app" && pathname.startsWith(k)))?.[1] ||
    "e-Wakeel";

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} />
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="flex-1 overflow-y-auto p-4 sm:p-6"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
