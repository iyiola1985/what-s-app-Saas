"use client";

import { createContext, useContext } from "react";
import { idleState, type ActionState } from "@/lib/action";

const ActionStateContext = createContext<ActionState>(idleState);

export function ActionStateProvider({
  value,
  children,
}: {
  value: ActionState;
  children: React.ReactNode;
}) {
  return <ActionStateContext.Provider value={value}>{children}</ActionStateContext.Provider>;
}

export function useActionFormState(): ActionState {
  return useContext(ActionStateContext);
}
