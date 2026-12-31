import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

export function Table({ density, verticalAlign, dividers, className, ...props }: ComponentPropsWithoutRef<"table"> & {
  density?: "compact"; verticalAlign?: "top" | "middle"; dividers?: "none";
}) {
  return <div className="ui-table-scroll" tabIndex={0} role="region" aria-label={props["aria-label"] ?? "Table"}>
    <table {...props} className={cn("ui-table", className)} data-density={density} data-align={verticalAlign} data-dividers={dividers} />
  </div>;
}

export function TableHeader(props: ComponentPropsWithoutRef<"thead">) { return <thead {...props} />; }
export function TableBody(props: ComponentPropsWithoutRef<"tbody">) { return <tbody {...props} />; }
export function TableRow({ isHeaderRow, ...props }: ComponentPropsWithoutRef<"tr"> & { isHeaderRow?: boolean }) {
  return <tr {...props} />;
}
export function TableCell(props: ComponentPropsWithoutRef<"td">) { return <td {...props} />; }
export function TableHeaderCell(props: ComponentPropsWithoutRef<"th">) { return <th {...props} />; }
