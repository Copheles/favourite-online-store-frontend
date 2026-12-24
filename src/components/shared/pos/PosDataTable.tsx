import { cn } from "@/lib/utils";

export function PosDataTable({
  children,
  className,
  scrollMode = "card",
}: {
  children: React.ReactNode;
  className?: string;
  /** `card` clips for rounded corners; `x` grows vertically with horizontal scroll only */
  scrollMode?: "card" | "x";
}) {
  if (scrollMode === "x") {
    return (
      <div
        className={cn(
          "overflow-x-auto rounded-xl border border-border/70 bg-card shadow-card",
          className,
        )}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border/70 bg-card shadow-card",
        className,
      )}
    >
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export function PosTable({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <table className={cn("min-w-full text-sm tabular-nums", className)}>{children}</table>
  );
}

export function PosTableHead({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <thead className="border-b border-border/60 bg-muted/50 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
      {children}
    </thead>
  );
}

export function PosTableBody({
  children,
}: {
  children: React.ReactNode;
}) {
  return <tbody>{children}</tbody>;
}

export function PosTableRow({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLTableRowElement>;
}) {
  return (
    <tr
      onClick={onClick}
      className={cn(
        "border-t border-border/60 transition-colors duration-100 hover:bg-muted/40",
        onClick && "cursor-pointer",
        className,
      )}
    >
      {children}
    </tr>
  );
}

export function PosTableCell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td className={cn("px-4 py-3 align-middle text-foreground first:pl-5 last:pr-5", className)}>
      {children}
    </td>
  );
}

export function PosTableHeaderCell({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <th className={cn("px-4 py-3.5 font-semibold first:pl-5 last:pr-5", className)}>
      {children}
    </th>
  );
}
