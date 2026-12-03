import { bindRequestScope, type TenantScope } from "@chatflow/database";
import { cache } from "react";

bindRequestScope(cache(() => ({ current: null as TenantScope | null })));
