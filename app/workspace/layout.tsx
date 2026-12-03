import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/Shell";

export const metadata: Metadata = {
  title: "Workspace · PropertyNeer Bangladesh",
  description: "Role-based workspace with all 30 PropertyNeer dashboards."
};

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
