import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { PosModule } from "@/constants/posModules";
import { cn } from "@/lib/utils";

interface ModuleTileProps {
  module: PosModule;
}

export function ModuleTile({ module }: ModuleTileProps) {
  const { t } = useTranslation();
  const Icon = module.icon;

  return (
    <NavLink
      to={module.path}
      className={({ isActive }) =>
        cn(
          "group relative flex h-full min-h-[120px] flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-4 shadow-card transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 motion-reduce:hover:translate-y-0 sm:min-h-[132px] sm:p-5 lg:min-h-[140px]",
          isActive && "border-primary/30 bg-accent/40",
        )
      }
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -bottom-6 -right-6 size-24 rounded-full blur-[1px] transition-opacity duration-150 ease-out group-hover:opacity-100 opacity-90 sm:size-28",
          module.bubbleColor,
        )}
      />

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-2 py-5 text-center sm:py-6">
        {module.badge != null && module.badge > 0 && (
          <span className="absolute right-3 top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
            {module.badge}
          </span>
        )}

        <div
          className={cn(
            "flex size-12 items-center justify-center rounded-2xl ring-1 ring-inset ring-foreground/[0.04] transition-transform duration-200 group-hover:scale-105 motion-reduce:group-hover:scale-100 sm:size-14",
            module.iconBg,
          )}
        >
          <Icon
            className={cn("size-6 sm:size-7", module.iconColor)}
            strokeWidth={1.75}
          />
        </div>

        <span className="mt-3 text-[15px] font-semibold tracking-tight text-foreground sm:mt-4 sm:text-base lg:text-lg">
          {t(module.labelKey)}
        </span>
      </div>
    </NavLink>
  );
}
