import Image from "next/image";
import { formatCurrency } from "@/lib/format";

/** Compact read-only list of order/bag lines. */
export function OrderLines({
  lines,
}: {
  lines: {
    key: string;
    name: string;
    size: string | null;
    quantity: number;
    lineTotal: number;
    image?: string | null;
  }[];
}) {
  return (
    <ul className="divide-y">
      {lines.map((line) => (
        <li key={line.key} className="flex items-center gap-3 py-3">
          {line.image ? (
            <div className="relative h-14 w-14 shrink-0">
              <Image
                src={line.image}
                alt=""
                fill
                sizes="56px"
                className="rounded-md border object-cover"
              />
            </div>
          ) : null}
          <div className="flex-1 text-sm">
            <p className="font-medium">{line.name}</p>
            <p className="text-muted-foreground">
              {line.size ? `Size ${line.size} · ` : ""}Qty {line.quantity}
            </p>
          </div>
          <p className="text-sm font-medium">
            {formatCurrency(line.lineTotal)}
          </p>
        </li>
      ))}
    </ul>
  );
}
