import Image from "next/image";
import clsx from "clsx";

/** Brand lockup: globe-and-skyline emblem + compact wordmark (header, admin, login). */
export function Logo({ size = "md", className, priority }: { size?: "sm" | "md"; className?: string; priority?: boolean }) {
  return (
    <span className={clsx("flex items-center gap-1.5 sm:gap-2", className)}>
      <Image
        src="/brand/plantorelocate-emblem.svg"
        alt=""
        width={58}
        height={48}
        priority={priority}
        className={size === "sm" ? "h-9 w-auto" : "h-7 w-auto min-[400px]:h-9 sm:h-11"}
      />
      <Image
        src="/brand/plantorelocate-wordmark-compact.svg"
        alt="PlanToRelocate"
        width={172}
        height={24}
        priority={priority}
        className={size === "sm" ? "h-5 w-auto" : "h-4 w-auto min-[400px]:h-5 sm:h-6"}
      />
    </span>
  );
}

/** Full logo with tagline, white, for the navy footer. */
export function LogoReversed({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/plantorelocate-logo-mono-white.svg"
      alt="PlanToRelocate: Your World. Your Next Move."
      width={231}
      height={60}
      className={clsx("h-14 w-auto", className)}
    />
  );
}
