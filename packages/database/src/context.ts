import { AsyncLocalStorage } from "node:async_hooks";

export type TenantScope = {
  userId: string;
  organizationId: string | null;
};

export type TenantBox = {
  current: TenantScope | null;
};

const globals = globalThis as unknown as {
  chatflowTenant?: AsyncLocalStorage<TenantScope>;
  chatflowTenantBound?: AsyncLocalStorage<true>;
  chatflowTenantReader?: () => TenantBox;
};

const storage = globals.chatflowTenant ?? new AsyncLocalStorage<TenantScope>();
globals.chatflowTenant = storage;
const bound = globals.chatflowTenantBound ?? new AsyncLocalStorage<true>();
globals.chatflowTenantBound = bound;

export function bindRequestScope(read: () => TenantBox): void {
  globals.chatflowTenantReader = read;
}

function requestScope(): TenantBox | null {
  const read = globals.chatflowTenantReader;
  if (!read) {
    return null;
  }
  try {
    return read();
  } catch {
    return null;
  }
}

export function currentTenant(): TenantScope | null {
  return requestScope()?.current ?? storage.getStore() ?? null;
}

export function enterTenant(scope: TenantScope): void {
  storage.enterWith(scope);
  const box = requestScope();
  if (box) {
    box.current = scope;
  }
}

export function queriesAreBound(): boolean {
  return bound.getStore() === true;
}

export function runBound<T>(run: () => Promise<T>): Promise<T> {
  return bound.run(true, run);
}
