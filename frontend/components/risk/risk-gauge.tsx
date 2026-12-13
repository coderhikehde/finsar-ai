import { cn } from "@/lib/utils";

interface RiskGaugeProps {
  score: number;
  size?: number;
  label?: string;
  className?: string;
}

function tone(score: number): { stroke: string; text: string; label: string } {
  if (score >= 90) return { stroke: "hsl(var(--destructive))", text: "text-destructive", label: "Critical" };
  if (score >= 70) return { stroke: "hsl(var(--warning))", text: "text-warning", label: "High" };
  if (score >= 40) return { stroke: "hsl(var(--info))", text: "text-info", label: "Medium" };
  return { stroke: "hsl(var(--success))", text: "text-success", label: "Low" };
}

export function RiskGauge({ score, size = 132, label, className }: RiskGaugeProps) {
  const bounded = Math.max(0, Math.min(100, Math.round(score)));
  const strokeWidth = size / 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (bounded / 100) * circumference;
  const colours = tone(bounded);

  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Risk score ${bounded} out of 100, ${colours.label}`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colours.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          style={{ transition: "stroke-dasharray 600ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("text-3xl font-semibold leading-none tabular", colours.text)}>{bounded}</span>
        <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label ?? colours.label}
        </span>
        <span className="text-[9px] text-muted-foreground/80">/ 100</span>
      </div>
    </div>
  );
}
