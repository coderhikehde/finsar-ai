"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const AXIS = {
  stroke: "hsl(var(--muted-foreground))",
  fontSize: 11,
  tickLine: false,
  axisLine: false
};

const TOOLTIP_STYLE = {
  background: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
  color: "hsl(var(--popover-foreground))",
  boxShadow: "0 10px 30px -12px hsl(var(--shadow) / 0.35)"
};

export interface SignalPoint {
  date: string;
  signals: number;
  investigations: number;
}

export function SignalsAreaChart({ data }: { data: SignalPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <defs>
          <linearGradient id="signals-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.28} />
            <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="investigations-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--info))" stopOpacity={0.22} />
            <stop offset="100%" stopColor="hsl(var(--info))" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis dataKey="date" {...AXIS} />
        <YAxis allowDecimals={false} {...AXIS} width={40} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: "hsl(var(--border))" }} />
        <Area
          type="monotone"
          dataKey="signals"
          name="Risk signals"
          stroke="hsl(var(--accent))"
          strokeWidth={2}
          fill="url(#signals-gradient)"
        />
        <Area
          type="monotone"
          dataKey="investigations"
          name="Investigations"
          stroke="hsl(var(--info))"
          strokeWidth={2}
          fill="url(#investigations-gradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export interface TypologySlice {
  name: string;
  value: number;
}

const TYPOLOGY_COLOURS = [
  "hsl(var(--accent))",
  "hsl(var(--info))",
  "hsl(var(--warning))",
  "hsl(var(--destructive))",
  "hsl(var(--primary))"
];

export function TypologyDonut({ data }: { data: TypologySlice[] }) {
  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row">
      <div className="relative h-[190px] w-full max-w-[190px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={54}
              outerRadius={78}
              paddingAngle={2}
              stroke="hsl(var(--card))"
              strokeWidth={2}
            >
              {data.map((slice, index) => (
                <Cell key={slice.name} fill={TYPOLOGY_COLOURS[index % TYPOLOGY_COLOURS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular">{total}</span>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Cases</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-1.5">
        {data.map((slice, index) => (
          <li key={slice.name} className="flex items-center gap-2 text-xs">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: TYPOLOGY_COLOURS[index % TYPOLOGY_COLOURS.length] }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{slice.name}</span>
            <span className="font-medium tabular">{slice.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface IncomePoint {
  name: string;
  amount: number;
  tone?: "declared" | "observed" | "investigated";
}

const INCOME_COLOURS: Record<NonNullable<IncomePoint["tone"]>, string> = {
  declared: "hsl(var(--muted-foreground))",
  observed: "hsl(var(--warning))",
  investigated: "hsl(var(--accent))"
};

export function IncomeComparisonChart({ data }: { data: IncomePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={190}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
        <XAxis
          type="number"
          {...AXIS}
          tickFormatter={(value: number) => `₹${new Intl.NumberFormat("en-IN", { notation: "compact" }).format(value)}`}
        />
        <YAxis type="category" dataKey="name" {...AXIS} width={128} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(value) => [`₹${new Intl.NumberFormat("en-IN").format(Number(value))}`, "Amount"]}
        />
        <Bar dataKey="amount" name="Amount" radius={[0, 4, 4, 0]} maxBarSize={28}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={INCOME_COLOURS[entry.tone ?? "observed"]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
export interface RiskBand {
  band: string;
  count: number;
}

export function RiskDistributionChart({ data }: { data: RiskBand[] }) {
  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis dataKey="band" {...AXIS} />
        <YAxis allowDecimals={false} {...AXIS} width={36} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "hsl(var(--muted))" }} />
        <Bar dataKey="count" name="Cases" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {data.map((entry) => (
            <Cell
              key={entry.band}
              fill={
                entry.band === "Critical"
                  ? "hsl(var(--destructive))"
                  : entry.band === "High"
                    ? "hsl(var(--warning))"
                    : entry.band === "Medium"
                      ? "hsl(var(--info))"
                      : "hsl(var(--success))"
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
