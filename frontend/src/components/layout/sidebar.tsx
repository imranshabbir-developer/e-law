"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Briefcase,
  Users,
  UserCog,
  Building2,
  Database,
  FileBarChart2,
  ScrollText,
  ChevronLeft,
  ChevronRight,
  Scale,
  ClipboardList,
  Wallet,
  FolderOpen,
  CheckSquare,
  Activity,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/auth-context";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
  permission?: string;
};

const items: NavItem[] = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard" },
  {
    href: "/app/diary",
    label: "Diary",
    icon: CalendarDays,
    roles: ["firm_admin", "junior", "munshi", "super_admin"],
    permission: "diary",
  },
  {
    href: "/app/intake",
    label: "Intake",
    icon: ClipboardList,
    roles: ["firm_admin", "junior", "munshi", "super_admin"],
    permission: "intake",
  },
  {
    href: "/app/cases",
    label: "Cases",
    icon: Briefcase,
    roles: ["firm_admin", "junior", "munshi", "super_admin"],
    permission: "cases",
  },
  {
    href: "/app/clients",
    label: "Clients",
    icon: Users,
    roles: ["firm_admin", "super_admin"],
    permission: "clients",
  },
  {
    href: "/app/documents",
    label: "Documents",
    icon: FolderOpen,
    roles: ["firm_admin", "junior", "munshi", "super_admin"],
    permission: "documents",
  },
  {
    href: "/app/tasks",
    label: "Tasks",
    icon: CheckSquare,
    roles: ["firm_admin", "junior", "munshi", "super_admin"],
    permission: "tasks",
  },
  {
    href: "/app/billing",
    label: "Billing",
    icon: Wallet,
    roles: ["firm_admin", "super_admin"],
    permission: "billing",
  },
  {
    href: "/app/ops",
    label: "Ops KPIs",
    icon: Activity,
    roles: ["firm_admin", "super_admin"],
    permission: "ops",
  },
  {
    href: "/app/staff",
    label: "Users",
    icon: UserCog,
    roles: ["firm_admin", "super_admin"],
    permission: "staff",
  },
  {
    href: "/app/reports",
    label: "Reports",
    icon: FileBarChart2,
    roles: ["firm_admin", "super_admin"],
    permission: "reports",
  },
  {
    href: "/app/audit",
    label: "Audit",
    icon: ScrollText,
    roles: ["firm_admin", "super_admin"],
    permission: "audit",
  },
  {
    href: "/app/firms",
    label: "Firms",
    icon: Building2,
    roles: ["super_admin"],
    permission: "firms",
  },
  {
    href: "/app/master",
    label: "Master data",
    icon: Database,
    roles: ["super_admin"],
    permission: "master",
  },
  {
    href: "/app/portal",
    label: "My cases",
    icon: Briefcase,
    roles: ["client"],
    permission: "portal",
  },
];

export function Sidebar() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const role = user?.role;
  const perms = user?.permissions;
  const visible = items.filter((i) => {
    if (role === "super_admin") return !i.roles || i.roles.includes("super_admin") || !i.roles;
    if (perms && i.permission) return perms.includes(i.permission);
    return !i.roles || (role && i.roles.includes(role));
  });

  return (
    <aside
      className={cn(
        "relative flex h-full flex-col bg-primary-dark text-white transition-all duration-200 print-hide",
        collapsed ? "w-16" : "w-[248px]"
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(201,162,39,0.2),transparent_42%)]" />
      <div className="relative z-10 flex h-16 items-center gap-2.5 border-b border-white/10 px-3.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
          <Scale className="h-4 w-4 text-accent" />
        </span>
        {!collapsed && (
          <Link href="/app" className="min-w-0">
            <div className="truncate text-[16px] font-semibold tracking-tight">e-Wakeel</div>
            <div className="truncate text-[11px] text-white/60">
              {user?.firm_name || "Platform admin"}
            </div>
          </Link>
        )}
      </div>

      {!collapsed && (
        <div className="relative z-10 px-4 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
          Menu
        </div>
      )}

      <nav className="relative z-10 flex-1 overflow-y-auto px-2.5 pb-3 pt-1">
        {visible.map((item) => {
          const active =
            pathname === item.href || (item.href !== "/app" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "mb-1 flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] leading-snug transition-colors",
                active
                  ? "bg-white/15 font-semibold text-white"
                  : "text-white/78 hover:bg-white/10 hover:text-white"
              )}
              title={item.label}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="relative z-10 m-2.5 flex h-10 items-center justify-center rounded-xl border border-white/10 text-white/70 hover:bg-white/10"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>
    </aside>
  );
}
