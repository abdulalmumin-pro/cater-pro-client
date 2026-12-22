"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { formatNumber } from "@/lib/format";
import { ChartEmptyState } from "./ChartEmptyState";
import { tooltipStyle } from "./chart-utils";

export interface StatusChartDatum {
  name: string;
  value: number;
  color: string;
}

interface BookingStatusMixChartProps {
  data: StatusChartDatum[];
  emptyMessage: string;
}

export function BookingStatusMixChart({
  data,
  emptyMessage,
}: BookingStatusMixChartProps) {
  if (data.length === 0) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  return (
    <div className="mt-5 grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={56}
              outerRadius={88}
              paddingAngle={2}
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value, name) => [
                `${formatNumber(Number(value))} booking${Number(value) === 1 ? "" : "s"}`,
                String(name),
              ]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-2.5">
        {data.map((entry) => (
          <li
            key={entry.name}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color }}
                aria-hidden="true"
              />
              <span className="truncate text-muted-foreground">
                {entry.name}
              </span>
            </span>
            <span className="font-semibold text-foreground">
              {formatNumber(entry.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
