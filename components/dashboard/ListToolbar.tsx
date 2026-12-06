"use client";

import Form from "next/form";
import { SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import type { Option } from "@/lib/admin-list";

const selectClass = "h-9 rounded-md border bg-transparent px-3 text-sm";

/**
 * Search, status filter and sort for a dashboard table. A GET form via
 * next/form, so the state lives in the URL and changes navigate client-side.
 */
export function ListToolbar({
  action,
  label,
  placeholder,
  q,
  sort,
  sorts,
  status,
  statuses,
}: {
  action: string;
  label: string;
  placeholder: string;
  q: string;
  sort: string;
  sorts: readonly Option[];
  status?: string;
  statuses?: readonly Option[];
}) {
  const submit = (event: React.ChangeEvent<HTMLSelectElement>) =>
    event.currentTarget.form?.requestSubmit();

  return (
    <Form
      action={action}
      role="search"
      className="flex flex-col gap-3 md:flex-row md:items-center"
    >
      <div className="relative flex-1">
        <label htmlFor="list-q" className="sr-only">
          {label}
        </label>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="list-q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder={placeholder}
          className="pl-9"
          maxLength={80}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {statuses ? (
          <>
            <label
              htmlFor="list-status"
              className="text-sm text-muted-foreground"
            >
              Status
            </label>
            <select
              id="list-status"
              name="status"
              defaultValue={status ?? ""}
              onChange={submit}
              className={selectClass}
            >
              <option value="">All</option>
              {statuses.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </>
        ) : null}
        <label htmlFor="list-sort" className="text-sm text-muted-foreground">
          Sort
        </label>
        <select
          id="list-sort"
          name="sort"
          defaultValue={sort}
          onChange={submit}
          className={selectClass}
        >
          {sorts.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonVariants({ size: "sm" })}>
          Search
        </button>
      </div>
    </Form>
  );
}
