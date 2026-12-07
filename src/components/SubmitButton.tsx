"use client";
import { useFormStatus } from "react-dom";
import { btn, cx } from "./ui";

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  className,
  ...rest
}: React.ComponentProps<"button"> & { pendingText?: string; variant?: keyof typeof btn }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || rest.disabled} className={cx(btn[variant], className)} {...rest}>
      {pending ? (pendingText ?? "Saving…") : children}
    </button>
  );
}
