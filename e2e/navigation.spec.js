import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test.beforeEach(async ({ page }) => {
  await login(page);
});

test("التنقل عبر الشريط السفلي بين كل الشاشات الرئيسية", async ({ page }) => {
  await page.getByRole("button", { name: "المخازن" }).click();
  await expect(page).toHaveURL("/warehouses");
  await expect(page.getByRole("button", { name: "إضافة مخزن" })).toBeVisible();

  await page.getByRole("button", { name: "الأصناف" }).click();
  await expect(page).toHaveURL("/items");
  await expect(page.getByRole("button", { name: "إضافة صنف" })).toBeVisible();

  await page.getByRole("button", { name: "الأرصدة" }).click();
  await expect(page).toHaveURL("/stocks");
  await expect(page.getByLabel("فلترة بالمخزن")).toBeVisible();

  await page.getByRole("button", { name: "الحركات" }).click();
  await expect(page).toHaveURL("/movements");
  await expect(page.getByRole("tab", { name: "دخول" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "خروج" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "تحويل بين مخازن" })).toBeVisible();

  await page.getByRole("button", { name: "الرئيسية" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("عدد الأصناف")).toBeVisible();
  await expect(page.getByText("عدد المخازن")).toBeVisible();
});

test("لوحة التحكم تعرض أرقامًا حقيقية وليس أصفارًا بعد انتهاء التحميل", async ({ page }) => {
  await page.goto("/");
  // تحميل أول مرة قد يستغرق وقتًا على سيرفر PHP التطويري أحادي الخيط
  await expect(page.locator(".MuiSkeleton-root")).toHaveCount(0, { timeout: 10000 });

  const itemsValue = page.locator(".MuiCard-root", { hasText: "عدد الأصناف" }).locator("h5");
  const warehousesValue = page.locator(".MuiCard-root", { hasText: "عدد المخازن" }).locator("h5");

  await expect(itemsValue).not.toHaveText("0");
  await expect(warehousesValue).not.toHaveText("0");
});

test("على الموبايل تُعرض القوائم كبطاقات وليس كجدول أفقي", async ({ page }) => {
  await page.goto("/items");
  await expect(page.locator("table")).toHaveCount(0);
  await expect(page.locator(".MuiCard-root").first()).toBeVisible();
});

test("القائمة الجانبية (شريط الحساب) تحتوي بيانات المستخدم وتسجيل الخروج", async ({ page }) => {
  await page.getByRole("button", { name: "حساب المستخدم" }).click();
  await expect(page.getByText("مدير النظام")).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "تسجيل الخروج" })).toBeVisible();
});
