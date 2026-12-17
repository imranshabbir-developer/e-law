"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

type Note = {
  id: number;
  title: string;
  body: string;
  kind: string;
  read_at: string | null;
  created_at: string;
  link?: string;
};

export default function NotificationsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await api<Note[] | { results: Note[] }>("/api/notifications/");
      return Array.isArray(res) ? res : res.results || [];
    },
  });
  const markAll = useMutation({
    mutationFn: () => api("/api/notifications/read/", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Notifications</CardTitle>
        <Button size="sm" variant="outline" onClick={() => markAll.mutate()}>
          Mark all read
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {(data || []).map((n) => (
          <div key={n.id} className="rounded border border-border px-2.5 py-2 text-xs">
            <div className="flex items-center gap-2">
              <p className="font-medium">{n.title}</p>
              {!n.read_at && <Badge>New</Badge>}
              <Badge tone="muted">{n.kind}</Badge>
            </div>
            <p className="mt-1 text-muted-foreground">{n.body}</p>
            <p className="mt-1 text-2xs text-muted-foreground">{formatDate(n.created_at)}</p>
          </div>
        ))}
        {!data?.length && <p className="text-xs text-muted-foreground">No notifications.</p>}
      </CardContent>
    </Card>
  );
}
