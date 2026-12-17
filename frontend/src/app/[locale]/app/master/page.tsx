"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const resources = [
  { id: "provinces", label: "Provinces", path: "/api/masterdata/provinces/" },
  { id: "districts", label: "Districts", path: "/api/masterdata/districts/" },
  { id: "court-levels", label: "Court levels", path: "/api/masterdata/court-levels/" },
  { id: "courts", label: "Courts", path: "/api/masterdata/courts/" },
  { id: "categories", label: "Categories", path: "/api/masterdata/categories/" },
  { id: "stages", label: "Stages", path: "/api/masterdata/stages/" },
  { id: "hearing-outcomes", label: "Hearing outcomes", path: "/api/masterdata/hearing-outcomes/" },
  { id: "disposal-results", label: "Disposal results", path: "/api/masterdata/disposal-results/" },
];

export default function MasterDataPage() {
  const [active, setActive] = useState(resources[0]);
  const { data, isLoading } = useQuery({
    queryKey: ["master", active.id],
    queryFn: () => api<{ results: { id: number; name: string; code?: string; is_active?: boolean }[] }>(active.path),
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {resources.map((r) => (
          <Button key={r.id} size="sm" variant={r.id === active.id ? "default" : "outline"} onClick={() => setActive(r)}>
            {r.label}
          </Button>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{active.label}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {isLoading && <p className="text-xs text-muted-foreground">Loading…</p>}
          {(data?.results || []).map((row) => (
            <div key={row.id} className="flex items-center justify-between rounded border border-border px-2 py-1.5 text-xs">
              <span className="font-medium">{row.name}</span>
              <div className="flex gap-1.5">
                {row.code && <Badge tone="muted">{row.code}</Badge>}
                {row.is_active === false && <Badge tone="danger">Inactive</Badge>}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
