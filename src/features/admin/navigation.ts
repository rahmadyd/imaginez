export const views = [
  "overview",
  "frames",
  "backgrounds",
  "locations",
  "activity",
] as const;
export type AdminView = (typeof views)[number];
export function currentView(path: string, query: string | null): AdminView {
  if (path.startsWith("/admin/backgrounds")) return "backgrounds";
  if (path.startsWith("/admin/templates/")) return "frames";
  return views.find((v) => v !== "backgrounds" && v === query) ?? "overview";
}
export function viewUrl(view: AdminView) {
  if (view === "backgrounds") return "/admin/backgrounds";
  return view === "overview" ? "/admin" : "/admin?view=" + view;
}
export function framePage<
  T extends { name: string; published: boolean; isActive?: boolean },
>(items: T[], query: string, status: string, page: number) {
  const term = query.trim().toLocaleLowerCase("id");
  const matches = items.filter(
    (item) =>
      item.name.toLocaleLowerCase("id").includes(term) &&
      (status === "all" ||
        (item.isActive ?? item.published) === (status === "active"))
  );
  const size = 5;
  const pages = Math.max(1, Math.ceil(matches.length / size));
  const current = Math.min(pages, Math.max(page, 1));
  return {
    items: matches.slice((current - 1) * size, current * size),
    total: matches.length,
    pages,
    current,
  };
}
