"use client";

import { useActionState, type ReactNode } from "react";
import { ActionStateProvider } from "@/components/forms/form-state";
import { FormError } from "@/components/forms/fields";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { idleState, type ActionState } from "@/lib/action";

export function BoundForm({
  action,
  submit,
  children,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  submit: string;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, idleState);
  return (
    <ActionStateProvider value={state}>
      <form action={formAction} className="space-y-4">
        <FormError state={state} />
        {state.status === "success" && state.message ? <Alert>{state.message}</Alert> : null}
        {state.link ? (
          <Alert>
            <span className="block font-medium">Invitation link</span>
            <a className="mt-1 block break-all text-forest-800" href={state.link}>
              {state.link}
            </a>
          </Alert>
        ) : null}
        {state.secret ? (
          <Alert>
            <span className="block font-medium">Shown once</span>
            <code className="mt-2 block break-all rounded-xl bg-paper px-3 py-2 font-mono text-xs">{state.secret}</code>
          </Alert>
        ) : null}
        {children}
        <Button type="submit" disabled={pending}>
          {pending ? "Working…" : submit}
        </Button>
      </form>
    </ActionStateProvider>
  );
}
