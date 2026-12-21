"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/format";
import type { StatsMonthlyRevenuePoint } from "@/types/stats";
import {
  formatCompactCurrency,
  formatMonthLabel,
  tooltipStyle,
} from "./chart-utils";

interface MonthlyRevenueChartProps {
  data: StatsMonthlyRevenuePoint[];
}

export function MonthlyRevenueChart({ data }: MonthlyRevenueChartProps) {
  const points = data.map((point, index) => {
    const { label, fullLabel } = formatMonthLabel(point.month);
    return {
      key: point.month || `month-${index}`,
      label,
      fullLabel,
      revenue: Number.isFinite(point.revenue) ? point.revenue : 0,
    };
  });

  return (
    <div className="mt-5 h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={points}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#e6d8c8"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#6b5a4e", fontSize: 12 }}
            minTickGap={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={60}
            tick={{ fill: "#6b5a4e", fontSize: 12 }}
            tickFormatter={(value) => formatCompactCurrency(Number(value))}
          />
          <Tooltip
            cursor={{ fill: "rgba(178, 58, 22, 0.06)" }}
            contentStyle={tooltipStyle}
            formatter={(value) => [formatCurrency(Number(value)), "Revenue"]}
            labelFormatter={(label, payload) => {
              const point = payload?.[0]?.payload as
                | { fullLabel?: string }
                | undefined;
              return point?.fullLabel ?? String(label);
            }}
          />
          <Bar
            dataKey="revenue"
            fill="#b23a16"
            radius={[8, 8, 0, 0]}
            maxBarSize={32}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
