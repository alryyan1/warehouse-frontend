import { test, expect } from "@playwright/test";

test.describe("تسجيل الدخول", () => {
  test("نجاح الدخول بحساب المدير وعرض الشريط السفلي", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("نظام المخزن")).toBeVisible();

    await page.getByLabel("اسم المستخدم").fill("admin");
    await page.getByLabel("كلمة المرور").fill("password");
    await page.getByRole("button", { name: "دخول" }).click();

    await page.waitForURL("/");
    await expect(page.getByRole("button", { name: "الرئيسية" })).toBeVisible();
    await expect(page.getByRole("button", { name: "المخازن" })).toBeVisible();
    await expect(page.getByRole("button", { name: "الأصناف" })).toBeVisible();
    await expect(page.getByRole("button", { name: "الأرصدة" })).toBeVisible();
    await expect(page.getByRole("button", { name: "الحركات" })).toBeVisible();
  });

  test("فشل الدخول ببيانات خاطئة يعرض رسالة خطأ", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("اسم المستخدم").fill("admin");
    await page.getByLabel("كلمة المرور").fill("wrong-password");
    await page.getByRole("button", { name: "دخول" }).click();

    await expect(page.getByText("بيانات الدخول غير صحيحة")).toBeVisible();
    await expect(page).toHaveURL("/login");
  });

  test("الوصول المباشر لصفحة محمية بدون جلسة يعيد التوجيه لتسجيل الدخول", async ({ page }) => {
    await page.goto("/items");
    await page.waitForURL("/login");
  });
});
