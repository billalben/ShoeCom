"use client";

import { useState } from "react";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SIZE_MAX_LENGTH } from "@/lib/schemas";

/** The subset of a Conform field's metadata these inputs need. */
type Field = { name: string; key?: string; errors?: string[] };

type SizeRow = { size: string; stock: number | string };

const US_RUN = ["7", "8", "9", "10", "11", "12"];

/**
 * SKU, compare-at price and the sizes/stock list for the product create and
 * edit forms. Sizes are posted as JSON in a hidden input (see `variantsSchema`).
 */
export function ProductInventoryFields({
  fields,
  defaults,
}: {
  fields: { sku: Field; compareAtPrice: Field; variants: Field };
  defaults?: { sku?: string; compareAtPrice?: string; variants?: SizeRow[] };
}) {
  const [rows, setRows] = useState<SizeRow[]>(defaults?.variants ?? []);

  const update = (index: number, patch: Partial<SizeRow>) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const addUsRun = () => {
    const existing = new Set(rows.map((row) => row.size));
    setRows([
      ...rows,
      ...US_RUN.filter((size) => !existing.has(size)).map((size) => ({
        size,
        stock: 0,
      })),
    ]);
  };

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-3">
          <Label htmlFor="product-sku">SKU (optional)</Label>
          <Input
            id="product-sku"
            key={fields.sku.key}
            name={fields.sku.name}
            defaultValue={defaults?.sku}
            placeholder="NK-AMP-001"
            autoCapitalize="characters"
          />
          <p className="text-red-500">{fields.sku.errors}</p>
        </div>
        <div className="flex flex-col gap-3">
          <Label htmlFor="product-compare-at">
            Compare-at price (USD, optional)
          </Label>
          <Input
            id="product-compare-at"
            key={fields.compareAtPrice.key}
            name={fields.compareAtPrice.name}
            defaultValue={defaults?.compareAtPrice}
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="159.99"
          />
          <p className="text-sm text-muted-foreground">
            Shown struck through when higher than the price.
          </p>
          <p className="text-red-500">{fields.compareAtPrice.errors}</p>
        </div>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium">Sizes and stock</legend>
        <input
          type="hidden"
          key={fields.variants.key}
          name={fields.variants.name}
          value={JSON.stringify(rows)}
        />

        {rows.length > 0 ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2 text-xs text-muted-foreground">
              <span>Size</span>
              <span>In stock</span>
              <span className="sr-only">Remove</span>
            </div>
            {rows.map((row, index) => (
              <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <Input
                  aria-label={`Size ${index + 1}`}
                  value={row.size}
                  maxLength={SIZE_MAX_LENGTH}
                  placeholder="9.5"
                  onChange={(event) =>
                    update(index, { size: event.target.value })
                  }
                />
                <Input
                  aria-label={`Stock for size ${row.size || index + 1}`}
                  type="number"
                  min="0"
                  step="1"
                  value={row.stock}
                  onChange={(event) =>
                    update(index, { stock: event.target.value })
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove size ${row.size || index + 1}`}
                  onClick={() => setRows(rows.filter((_, i) => i !== index))}
                >
                  <Trash2Icon className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No sizes yet.</p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRows([...rows, { size: "", stock: 0 }])}
          >
            <PlusIcon className="mr-1 h-4 w-4" /> Add size
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={addUsRun}>
            Add US 7–12
          </Button>
        </div>
        <p className="text-red-500">{fields.variants.errors}</p>
      </fieldset>
    </>
  );
}
