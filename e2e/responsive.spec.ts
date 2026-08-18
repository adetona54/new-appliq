import { expect, test } from "@playwright/test";

// The mobile design pass's contract (CLAUDE.md §6a records it as an
// invariant): no horizontal scroll at phone widths on any route, navigation
// switches bottom-bar/capsule at sm:, and the pipeline presents as a grouped
// vertical list below sm: and as the kanban above.

const ROUTES = [
  { name: "dashboard", path: "/dashboard" },
  { name: "list", path: "/" },
  { name: "pipeline", path: "/pipeline" },
  { name: "new", path: "/opportunities/new" },
];

/** The page never scrolls sideways — the pass's headline invariant. */
async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(
    () => document.scrollingElement!.scrollWidth - document.scrollingElement!.clientWidth,
  );
  expect(overflow, `horizontal overflow of ${overflow}px`).toBeLessThanOrEqual(0);
}

for (const route of ROUTES) {
  test(`${route.name}: no horizontal overflow`, async ({ page }) => {
    await page.goto(route.path);
    await page.waitForLoadState("domcontentloaded");
    await expectNoHorizontalOverflow(page);
  });
}

test("list: first opportunity detail has no horizontal overflow", async ({ page, baseURL }) => {
  await page.goto("/");
  const first = page.locator("main a[href^='/opportunities/']:not([href$='/new'])").first();
  if ((await first.count()) === 0) test.skip(true, "no seeded opportunities");
  await first.click();
  await page.waitForURL((u) => u.pathname.startsWith("/opportunities/"));
  await expectNoHorizontalOverflow(page);
});

// --- navigation shell -------------------------------------------------------

test("phone: bottom tab bar visible, capsule hidden", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone-only");
  await page.goto("/");
  await page.waitForLoadState("load");
  const bar = page.getByRole("navigation", { name: "Primary" }).last(); // BottomNav
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("link", { name: "Pipeline" })).toBeVisible();
});

test("desktop: side rail visible, bottom bar hidden", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop-only");
  await page.goto("/");
  // The rail replaced the header capsule in the sidebar-navigation pass. Its
  // <nav> carries the Primary label; the surrounding <aside> deliberately does
  // not (an aside is `complementary`, not `navigation`).
  const nav = page.getByRole("navigation", { name: "Primary" }).first();
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link", { name: "Pipeline" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Applications" })).toBeVisible();
  // The bottom bar is display:none at ≥sm: — assert via its fixed-positioned
  // container being detached from the layout box.
  const bottomHidden = await page
    .locator("nav[aria-label='Primary'] >> nth=1")
    .evaluate((el) => getComputedStyle(el).display === "none");
  expect(bottomHidden).toBe(true);
});

// --- pipeline presentations ---------------------------------------------------

test("phone: pipeline renders stage-grouped vertical list", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone-only");
  await page.goto("/pipeline");
  // Stage headers (SAVED/APPLIED/…) always render for all five stages; first()
  // because the hidden kanban carries the same headings in the DOM.
  await expect(page.getByRole("heading", { name: "Saved" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rejected" }).first()).toBeVisible();
  // The kanban track is hidden below sm:.
  const boardHidden = await page
    .locator(".overflow-x-auto")
    .first()
    .evaluate((el) => getComputedStyle(el).display === "none");
  expect(boardHidden).toBe(true);
});

test("desktop: pipeline renders the kanban columns", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop-only");
  await page.goto("/pipeline");
  // Every breakpoint assertion below reads computed styles, so the stylesheet
  // has to have landed — "domcontentloaded" is not enough under parallel
  // workers, and the flake it causes looks exactly like a layout regression.
  await page.waitForLoadState("load");
  const board = page.locator(".overflow-x-auto").first();
  await expect(board).toBeVisible();
  await expect(page.getByRole("heading", { name: "Saved" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rejected" }).first()).toBeVisible();
});

// --- the wedge: checklist controls are thumb-sized on phones ------------------

test("phone: checklist status buttons meet 40px height", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone-only");
  await page.goto("/");
  const hrefs = await page
    .locator("main a[href^='/opportunities/']:not([href$='/new'])")
    .evaluateAll((els) => [...new Set(els.map((el) => (el as HTMLAnchorElement).getAttribute("href")))]);

  // Walk rows until one has documents — seeded data may lead with an
  // opportunity whose checklist is empty (no radiogroup to measure).
  let control = page.getByRole("radiogroup", { name: "Document status" }).first();
  for (const href of hrefs.slice(0, 6)) {
    await page.goto(href!);
    control = page.getByRole("radiogroup", { name: "Document status" }).first();
    if ((await control.count()) > 0) break;
  }
  if ((await control.count()) === 0) test.skip(true, "no seeded opportunity has documents");

  const height = await control.locator("button").first().evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeGreaterThanOrEqual(40);
});

test("dashboard: notification bell renders", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForLoadState("load"); // visibility here is a CSS question
  // Two bells are in the DOM — one in the desktop rail, one in the mobile bar —
  // and exactly one is displayed at any width. Filtering on visibility is the
  // assertion that matters: the bell is reachable, and only once.
  const bells = page
    .getByRole("button", { name: /^Notifications/ })
    .filter({ visible: true });
  await expect(bells).toHaveCount(1);
  await expect(bells.first()).toBeVisible();
});

// --- screenshots for the record ------------------------------------------------
// Captured on every run into e2e/screenshots/ — cheap, and diffing them is
// the fastest design review there is.

const SHOTS = [
  { name: "dashboard", path: "/dashboard" },
  { name: "list", path: "/" },
  { name: "pipeline", path: "/pipeline" },
];

for (const shot of SHOTS) {
  test(`screenshot ${shot.name}`, async ({ page }, testInfo) => {
    await page.goto(shot.path);
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({
      path: `e2e/screenshots/${testInfo.project.name}-${shot.name}.png`,
      fullPage: true,
    });
  });
}

// The checklist is the wedge and the only place recommendation letters render
// in full, so it gets a shot of its own. Reached by navigation because the id
// is seeded, not fixed.
test("screenshot checklist", async ({ page }, testInfo) => {
  await page.goto("/");
  const first = page.locator("main a[href^='/opportunities/']:not([href$='/new'])").first();
  if ((await first.count()) === 0) test.skip(true, "no seeded opportunities");
  await first.click();
  await page.waitForURL((u) => u.pathname.startsWith("/opportunities/"));
  await page.waitForLoadState("domcontentloaded");
  await page.screenshot({
    path: `e2e/screenshots/${testInfo.project.name}-checklist.png`,
    fullPage: true,
  });
});
