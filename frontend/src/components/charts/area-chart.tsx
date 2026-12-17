"use client";

import {
  Area,
  AreaChart as ReAreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TOOLTIP_STYLE } from "./theme";

type Point = { label: string; value: number; date?: string };

export function HearingsAreaChart({ data, height = 240 }: { data: Point[]; height?: number }) {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center text-[13px] text-muted-foreground" style={{ height }}>
        No upcoming hearings
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <ReAreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="hearingFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#006838" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#006838" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8eee9" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#52605a" }} interval="preserveStartEnd" />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#52605a" }} width={28} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#006838"
            strokeWidth={2.5}
            fill="url(#hearingFill)"
            name="Hearings"
          />
        </ReAreaChart>
      </ResponsiveContainer>
    </div>
  );
}
