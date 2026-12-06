/** The parts of a Conform field's metadata the helpers below need. */
export type FieldMeta = {
  id: string;
  name: string;
  errorId: string;
  descriptionId: string;
  errors?: string[];
};

/**
 * id/name plus aria wiring for an input: `aria-invalid` when it has errors and
 * `aria-describedby` pointing at the error (and the hint, if there is one).
 * Pair with `<Label htmlFor={field.id}>`, `<FieldError>` and `<FieldHint>`.
 */
export function controlProps(field: FieldMeta, { hint = false } = {}) {
  const invalid = Boolean(field.errors?.length);
  const describedBy = [
    invalid ? field.errorId : null,
    hint ? field.descriptionId : null,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    id: field.id,
    name: field.name,
    "aria-invalid": invalid || undefined,
    "aria-describedby": describedBy || undefined,
  };
}

export function FieldError({ field }: { field: FieldMeta }) {
  return (
    <p id={field.errorId} className="text-sm text-red-600 empty:hidden">
      {field.errors?.join(" ")}
    </p>
  );
}

export function FieldHint({
  field,
  children,
}: {
  field: FieldMeta;
  children: React.ReactNode;
}) {
  return (
    <p id={field.descriptionId} className="text-sm text-muted-foreground">
      {children}
    </p>
  );
}

/** Form-level errors (rate limit, SKU clash...), announced when they appear. */
export function FormErrors({ errors }: { errors?: string[] }) {
  return errors?.length ? (
    <p role="alert" className="text-sm text-red-600">
      {errors.join(" ")}
    </p>
  ) : null;
}
