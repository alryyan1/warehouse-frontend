import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test("المدير يصل لصفحة المستخدمين عبر قائمة الحساب", async ({ page }) => {
  await login(page, "admin", "password");

  await page.getByRole("button", { name: "حساب المستخدم" }).click();
  await page.getByRole("menuitem", { name: "المستخدمون" }).click();

  await expect(page).toHaveURL("/users");
  await expect(page.getByRole("button", { name: "إضافة مستخدم" })).toBeVisible();
  await expect(page.getByText("موظف مخزن")).toBeVisible({ timeout: 10000 });
});

test("الموظف لا يرى خيار المستخدمين ولا يستطيع فتح الصفحة مباشرة", async ({ page }) => {
  await login(page, "staff", "password");

  await page.getByRole("button", { name: "حساب المستخدم" }).click();
  await expect(page.getByRole("menuitem", { name: "المستخدمون" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.goto("/users");
  await page.waitForURL("/");
});
