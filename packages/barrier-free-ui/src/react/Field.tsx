import {
  useId,
  type ReactNode,
} from "react";

export type FieldRenderProps = {
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
};

type FieldBaseProps = {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  /**
   * フィールド id を明示指定する。省略時は useId() で自動採番。
   * SSR フォーム（auth 等）で server/client の useId tree-context がズレて
   * hydration mismatch を起こす場合、安定 id を渡して回避する。
   */
  id?: string;
};

export type FieldProps =
  | (FieldBaseProps & { layout?: "stack"; children: (props: FieldRenderProps) => ReactNode })
  | (FieldBaseProps & { layout: "row"; group?: boolean; static?: false; children: (props: FieldRenderProps) => ReactNode })
  | (FieldBaseProps & { layout: "row"; static: true; group?: never; children: ReactNode });

export function Field(props: FieldProps) {
  const {
    label,
    hint,
    error,
    required = false,
    id: idProp,
    layout = "stack",
  } = props;
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const labelId = `${id}-label`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;
  const children = props.children;
  const control = typeof children === "function" ? children({ id, describedBy, invalid: Boolean(error) }) : children;
  const requiredMark = required && (
    <span className="bf-field__required" aria-hidden="true">
      必須
    </span>
  );
  const hintNode = hint && (
    <p className="bf-field__hint" id={hintId}>
      {hint}
    </p>
  );
  const errorNode = error && (
    <p className="bf-field__error" id={errorId} role="alert">
      {error}
    </p>
  );

  if (layout === "row") {
    const isStatic = "static" in props && props.static === true;
    const group = !isStatic && "group" in props && props.group === true;
    return (
      <div
        className="bf-field bf-field--row bf-infoitem"
        {...(group ? { role: "group", "aria-labelledby": labelId, ...(describedBy ? { "aria-describedby": describedBy } : {}) } : {})}
      >
        {isStatic || group ? (
          <span className="bf-field__label bf-infoitem__label" id={labelId}>
            {label}
            {requiredMark}
          </span>
        ) : (
          <label className="bf-field__label bf-infoitem__label" htmlFor={id} id={labelId}>
            {label}
            {requiredMark}
          </label>
        )}
        <div className="bf-infoitem__value bf-field__value">
          {}
          <div className="bf-field__inputs">
            {control}
            {hintNode}
          </div>
          {errorNode}
        </div>
      </div>
    );
  }

  return (
    <div className="bf-field">
      <label className="bf-field__label" htmlFor={id}>
        {label}
        {requiredMark}
      </label>
      {hintNode}
      {control}
      {errorNode}
    </div>
  );
}
