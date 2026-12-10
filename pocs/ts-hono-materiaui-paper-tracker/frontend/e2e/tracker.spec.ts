import { expect, test, type Page } from "@playwright/test";

async function shot(page: Page, name: string, fullPage = false) {
  await expect(page.locator(".mako-toast")).toHaveCount(0, { timeout: 10_000 });
  await page.screenshot({ path: `../printscreens/${name}.png`, fullPage });
}

test("a reader follows the suggested path, opens a PDF and sees progress", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Agentic Paper Tracker" })).toBeVisible();
  await expect(page.getByText("Read next: ReAct")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("The loop almost every agent harness still runs today.", { exact: false })).toBeVisible();
  await shot(page, "01-next-read");

  await page.getByRole("button", { name: "I already read it" }).click();
  await expect(page.getByText("Read next: ReAct")).toHaveCount(0);
  await expect(page.getByText(/Read next: /)).toBeVisible({ timeout: 15_000 });

  await page.getByRole("tab", { name: "All papers" }).click();
  await page.getByLabel("Search title, author or summary").fill("bitter lesson");
  await expect(page.getByText("Freehand: The Bitter Lesson Comes to Agent Harnesses")).toBeVisible();
  await page.getByLabel("Search title, author or summary").fill("");
  await page.getByText("Agentic Context Engineering", { exact: false }).first().click();
  await expect(page.getByText("Why read it:")).toBeVisible();
  await shot(page, "02-all-papers", true);

  const pdf = page.waitForResponse((r) => r.url().endsWith("/api/papers/2510.04618/pdf"), { timeout: 30_000 });
  await page.getByRole("button", { name: "Read the PDF" }).first().click();
  const reader = page.getByRole("dialog");
  await expect(reader).toBeVisible();
  await expect(reader.locator("iframe.pdf")).toHaveAttribute("src", "/api/papers/2510.04618/pdf");
  expect((await pdf).headers()["content-type"]).toBe("application/pdf");
  await page.waitForTimeout(1500);
  await shot(page, "03-pdf-reader");
  await reader.getByRole("button", { name: "Mark as done" }).click();
  await expect(reader).toHaveCount(0);

  await page.getByRole("tab", { name: "My progress" }).click();
  await expect(page.getByText("Done per topic")).toBeVisible();
  await expect(page.getByText("2/12")).toBeVisible();
  await shot(page, "04-my-progress");
});
