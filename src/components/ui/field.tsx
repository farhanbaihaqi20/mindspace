import * as React from "react";
import { cn } from "@/lib/utils";

type FieldProps = {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string};

// Form controls that can receive aria-describedby / aria-invalid directly.
// Wrapper elements (div, Controller, fragments) are skipped here; the few
// fields that wrap their control in a div reference the message id manually
// using the same deterministic scheme (`${htmlFor}-error` / `${htmlFor}-hint`).
const NATIVE_CONTROL_TAGS = new Set(["input", "select", "textarea"]);

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: FieldProps) {
  const generatedId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const baseId = htmlFor ?? `field-${generatedId}`;
  const errorId = `${baseId}-error`;
  const hintId = `${baseId}-hint`;
  const messageId = error ? errorId : hint ? hintId : undefined;

  let content = children;

  if (messageId && React.Children.count(children) === 1) {
    const child = React.Children.only(children);
    if (React.isValidElement(child)) {
      const childType = child.type;
      const isNativeControl =
        typeof childType === "string" && NATIVE_CONTROL_TAGS.has(childType);
      const isControlComponent =
        typeof childType === "function" || typeof childType === "object";
      if (isNativeControl || isControlComponent) {
        const childProps = child.props as Record<string, unknown>;
        const injectedProps: Record<string, unknown> = {};
        if (childProps["aria-describedby"] === undefined) {
          injectedProps["aria-describedby"] = messageId;
        }
        if (error && childProps["aria-invalid"] === undefined) {
          injectedProps["aria-invalid"] = true;
        }
        if (Object.keys(injectedProps).length > 0) {
          content = React.cloneElement(
            child as React.ReactElement<Record<string, unknown>>,
            injectedProps,
          );
        }
      }
    }
  }

  return (
    <div className={cn("flex w-full flex-col gap-1", className)}>
      <label
        htmlFor={htmlFor}
        className="text-[14px] leading-5 font-medium text-ink"
      >
        {label}
      </label>
      {content}
      {error ? (
        <p
          id={errorId}
          className="text-[12px] leading-4 font-medium text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={hintId}
          className="text-[14px] leading-[22px] font-normal text-muted"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
