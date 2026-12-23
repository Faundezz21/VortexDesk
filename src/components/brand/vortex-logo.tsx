import { useId } from "react";
import { cn } from "@/lib/utils";

export function VortexLogo({
  size = "md",
  showSubtitle = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `vd-bg-${uid}`;
  const accentId = `vd-accent-${uid}`;

  const iconSizes = {
    sm: "h-8 w-8",
    md: "h-9 w-9",
    lg: "h-12 w-12",
  };

  const textSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-2xl",
  };

  const pxSizes = {
    sm: 32,
    md: 36,
    lg: 48,
  };

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={pxSizes[size]}
        height={pxSizes[size]}
        fill="none"
        className={cn(iconSizes[size], "shrink-0 drop-shadow-xs")}
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={bgId}
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient
            id={accentId}
            x1="14"
            y1="14"
            x2="50"
            y2="50"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
        <path
          d="M32 14C41.941 14 50 22.059 50 32C50 36.12 48.616 39.917 46.288 42.952"
          stroke={`url(#${accentId})`}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M32 50C22.059 50 14 41.941 14 32C14 27.88 15.384 24.083 17.712 21.048"
          stroke="#ffffff"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M32 22C37.523 22 42 26.477 42 32C42 37.523 37.523 42 32 42C26.477 42 22 37.523 22 32"
          stroke={`url(#${accentId})`}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="32" cy="32" r="3.5" fill="#ffffff" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-bold tracking-tight text-slate-900",
            textSizes[size]
          )}
        >
          Vortex<span className="text-sky-600">Desk</span>
        </span>
        {showSubtitle && (
          <span className="mt-1 text-[11px] font-medium uppercase tracking-widest text-slate-400">
            Service Desk
          </span>
        )}
      </div>
    </div>
  );
}
