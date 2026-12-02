"use client";

import { useFormStatus } from "react-dom";
import { useActionFormState } from "@/components/forms/form-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/action";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

type TextProps = { label: string; name: string; error?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "name">;
type AreaProps = { label: string; name: string; error?: string } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name">;
type SelectProps = { label: string; name: string; error?: string } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name">;

export function Field({
  label,
  name,
  error,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function TextField({
  label,
  name,
  error,
  ...props
}: TextProps) {
  const state = useActionFormState();
  const message = error ?? state.fieldErrors?.[name]?.[0];
  return (
    <Field label={label} name={name} error={message}>
      <Input id={name} name={name} aria-invalid={Boolean(message)} {...props} />
    </Field>
  );
}

export function AreaField({
  label,
  name,
  error,
  ...props
}: AreaProps) {
  const state = useActionFormState();
  const message = error ?? state.fieldErrors?.[name]?.[0];
  return (
    <Field label={label} name={name} error={message}>
      <Textarea id={name} name={name} aria-invalid={Boolean(message)} {...props} />
    </Field>
  );
}

export function SelectField({
  label,
  name,
  error,
  children,
  ...props
}: SelectProps) {
  const state = useActionFormState();
  const message = error ?? state.fieldErrors?.[name]?.[0];
  return (
    <Field label={label} name={name} error={message}>
      <Select id={name} name={name} aria-invalid={Boolean(message)} {...props}>
        {children}
      </Select>
    </Field>
  );
}

export function SubmitButton({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending ? "Working…" : children}
    </Button>
  );
}

export function FormError({ state }: { state: ActionState }) {
  if (state.status !== "error" || !state.message) {
    return null;
  }
  return (
    <div role="alert" className="rounded-2xl border border-danger/30 bg-white px-4 py-3 text-sm text-danger">
      {state.message}
    </div>
  );
}

export function fieldError(state: ActionState, name: string): string | undefined {
  return state.fieldErrors?.[name]?.[0];
}
