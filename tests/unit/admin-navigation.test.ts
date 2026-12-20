import { expect, it } from "vitest";
import { currentView, framePage, views, viewUrl } from "../../src/features/admin/navigation";

it("maps every admin link to the selected menu", () => {
  for (const view of views) {
    const url = new URL(viewUrl(view), "https://example.test");
    expect(currentView(url.pathname, url.searchParams.get("view"))).toBe(view);
  }
  expect(currentView("/admin/templates/abc", null)).toBe("frames");
  expect(currentView("/admin", "unknown")).toBe("overview");
});

it("combines name and publication filters before paging", () => {
  const hidden = { name: "Senja", published: true, isActive: false };
  const list = [hidden, { name: "Senja", published: true }];
  expect(framePage(list, " SEN ", "hidden", 1).items).toEqual([hidden]);
  expect(framePage(list, "pagi", "all", 3).current).toBe(1);
});

it("clamps the page after removing the last frame", () => {
  const list = Array.from({ length: 6 }, (_, i) => ({
    name: String(i),
    published: true,
  }));
  expect(framePage(list, "", "active", 2).items).toEqual([list[5]]);
  expect(framePage(list.slice(0, 5), "", "all", 2).current).toBe(1);
});
