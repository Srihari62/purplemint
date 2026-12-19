import {
  ModuleViewsClient,
  type DashboardModuleKey,
} from "@/components/dashboard/ModuleViewsClient";

export function renderDashboardModule(
  moduleKey: DashboardModuleKey,
  title: string,
  description: string
) {
  return (
    <ModuleViewsClient
      moduleKey={moduleKey}
      title={title}
      description={description}
    />
  );
}
