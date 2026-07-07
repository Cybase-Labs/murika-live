import type { ReactNode } from "react";
import { DashboardRouteGuard } from "@/components/dashboard";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardRouteGuard>{children}</DashboardRouteGuard>;
}
