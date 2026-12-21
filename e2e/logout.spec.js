import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test("تسجيل الخروج يعيد التوجيه لصفحة الدخول ويمنع الوصول لاحقًا", async ({ page }) => {
  await login(page);

  await page.getByRole("button", { name: "حساب المستخدم" }).click();
  await page.getByRole("menuitem", { name: "تسجيل الخروج" }).click();

  await page.waitForURL("/login");

  await page.goto("/");
  await page.waitForURL("/login");
});
