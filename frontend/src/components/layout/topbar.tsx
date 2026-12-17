"use client";

import { Bell, LogOut, Search, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";

export function Topbar({ title }: { title: string }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");

  type Note = { read_at?: string | null };
  const { data: notes } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await api<Note[] | { results: Note[] }>("/api/notifications/");
      return Array.isArray(res) ? res : res.results || [];
    },
    enabled: !!user,
  });

  const unread = (notes || []).filter((n) => !n.read_at).length;

  async function onLogout() {
    await logout();
    toast.success("Logged out");
    router.push("/login");
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim().length >= 2) router.push(`/app/search?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <header
      data-app-topbar
      className="flex h-16 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6 print-hide"
    >
      <div>
        <h1 className="text-[16px] font-semibold tracking-tight text-foreground">{title}</h1>
        {user?.firm_name && (
          <p className="text-[12px] text-muted-foreground">{user.firm_name}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {user?.role !== "client" && (
          <form onSubmit={onSearch} className="hidden sm:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search cases, FIR, file no…"
                className="h-9 w-56 pl-8 text-[13px]"
              />
            </div>
          </form>
        )}
        <Link
          href="/app/notifications"
          className="relative rounded-lg p-2 hover:bg-primary-light"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4 text-muted-foreground" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] text-white">
              {unread}
            </span>
          )}
        </Link>
        <Link
          href="/app/profile"
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-primary-light"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-light text-primary">
            <User className="h-3.5 w-3.5" />
          </span>
          <span className="hidden text-[13px] sm:inline">
            {user?.first_name || user?.username}
          </span>
        </Link>
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={onLogout} title="Log out">
          <LogOut className="h-3.5 w-3.5" />
        </Button>
      </div>
    </header>
  );
}
