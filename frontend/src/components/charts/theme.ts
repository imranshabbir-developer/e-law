export type ChartPoint = { name: string; value: number; [key: string]: string | number };

export const CHART_COLORS = [
  "#006838",
  "#0f8a4b",
  "#c9a227",
  "#2f6b4f",
  "#5a9e78",
  "#8bb89a",
  "#004d29",
  "#d4b84a",
];

export const TOOLTIP_STYLE = {
  backgroundColor: "#fff",
  border: "1px solid #dde5e0",
  borderRadius: 10,
  fontSize: 12,
  boxShadow: "0 8px 24px rgba(26,36,32,0.08)",
};

export function titleCase(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
