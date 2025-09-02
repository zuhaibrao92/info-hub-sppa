
"use client";

import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";

export function LoadingSpinner({ className }: { className?: string }) {
  const { theme } = useTheme();

  return (
    <div className={cn("flex flex-col items-center justify-center gap-4", className)}>
      <svg
        width="60"
        height="60"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        className="animate-spin-slow"
        style={{ transformOrigin: 'center' }}
      >
        <style>
          {`
            .spinner-bar {
              animation: spinner-fade 1s linear infinite;
              fill: hsl(var(--primary));
            }
            .spinner-bar:nth-child(1) { animation-delay: 0s; }
            .spinner-bar:nth-child(2) { animation-delay: -0.916s; }
            .spinner-bar:nth-child(3) { animation-delay: -0.833s; }
            .spinner-bar:nth-child(4) { animation-delay: -0.75s; }
            .spinner-bar:nth-child(5) { animation-delay: -0.666s; }
            .spinner-bar:nth-child(6) { animation-delay: -0.583s; }
            .spinner-bar:nth-child(7) { animation-delay: -0.5s; }
            .spinner-bar:nth-child(8) { animation-delay: -0.416s; }
            .spinner-bar:nth-child(9) { animation-delay: -0.333s; }
            .spinner-bar:nth-child(10) { animation-delay: -0.25s; }
            .spinner-bar:nth-child(11) { animation-delay: -0.166s; }
            .spinner-bar:nth-child(12) { animation-delay: -0.083s; }

            @keyframes spinner-fade {
              0% { opacity: 1; }
              100% { opacity: 0.15; }
            }
             @keyframes spin-slow {
                from {
                    transform: rotate(0deg);
                }
                to {
                    transform: rotate(360deg);
                }
            }
            .animate-spin-slow {
                animation: spin-slow 1s linear infinite;
            }
          `}
        </style>
        <g>
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(30 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(60 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(90 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(120 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(150 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(180 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(210 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(240 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(270 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(300 12 12)" />
          <rect className="spinner-bar" x="11" y="1" width="2" height="5" rx="1" transform="rotate(330 12 12)" />
        </g>
      </svg>
      <p className="text-muted-foreground tracking-widest">loading...</p>
    </div>
  );
}
