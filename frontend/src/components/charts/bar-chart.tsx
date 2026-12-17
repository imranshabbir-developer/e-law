"use client";

import {
  Bar,
  BarChart as ReBarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS, TOOLTIP_STYLE, type ChartPoint } from "./theme";

export function BarSummaryChart({
  data,
  height = 240,
  color = CHART_COLORS[0],
  layout = "vertical",
}: {
  data: ChartPoint[];
  height?: number;
  color?: string;
  layout?: "vertical" | "horizontal";
}) {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center text-[13px] text-muted-foreground" style={{ height }}>
        No data yet
      </div>
    );
  }

  if (layout === "horizontal") {
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer>
          <ReBarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e8eee9" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#52605a" }} />
            <YAxis
              type="category"
              dataKey="name"
              width={96}
              tick={{ fontSize: 11, fill: "#52605a" }}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={16}>
              {data.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Bar>
          </ReBarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <ReBarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8eee9" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#52605a" }} interval={0} angle={-20} textAnchor="end" height={52} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#52605a" }} width={28} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} barSize={28} />
        </ReBarChart>
      </ResponsiveContainer>
    </div>
  );
}
