
"use client";

import { usePathname } from 'next/navigation';

export function PageTransitionWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The key={pathname} ensures the component re-mounts on route change, triggering the animation.
  return (
    <div key={pathname} className="animate-fade-in">
      {children}
    </div>
  );
}

    