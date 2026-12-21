import { test, expect } from "@playwright/test";
import { login } from "./helpers";

const API_URL = "http://localhost:8000/api";

test.afterEach(async ({ request }) => {
  // تنظيف أي أصناف اختبار متبقية من تشغيل فشل جزئيًا، حتى لا تتراكم بيانات يتيمة
  const loginRes = await request.post(`${API_URL}/login`, {
    data: { username: "admin", password: "password" },
  });
  const { token } = await loginRes.json();
  const itemsRes = await request.get(`${API_URL}/items`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const items = await itemsRes.json();
  const leftovers = (items.data ?? items).filter((i) => i.name?.includes("اختبار E2E"));
  for (const item of leftovers) {
    await request.delete(`${API_URL}/items/${item.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }
});

test("إدارة الأصناف: إضافة ثم تعديل ثم حذف صنف عبر الموبايل", async ({ page }) => {
  await login(page);
  await page.goto("/items");

  const unique = Date.now();
  const name = `صنف اختبار E2E ${unique}`;
  const editedName = `صنف اختبار E2E معدل ${unique}`;

  await page.getByRole("button", { name: "إضافة صنف" }).click();
  await expect(page.getByText("إضافة صنف")).toBeVisible();

  await page.getByLabel("الاسم").fill(name);
  await page.getByLabel("الوحدة").fill("قطعة");
  await page.getByRole("button", { name: "حفظ" }).click();

  await expect(page.getByText("تم الإضافة")).toBeVisible();
  await expect(page.getByText(name)).toBeVisible();

  await page.getByRole("button", { name: `تعديل ${name}` }).click();
  await page.getByLabel("الاسم").fill(editedName);
  await page.getByRole("button", { name: "حفظ" }).click();

  await expect(page.getByText("تم التعديل")).toBeVisible();
  await expect(page.getByText(editedName)).toBeVisible();

  await page.getByRole("button", { name: `حذف ${editedName}` }).click();
  await page.getByRole("button", { name: "تأكيد" }).click();

  await expect(page.getByText("تم الحذف")).toBeVisible();
  await expect(page.getByText(editedName)).toHaveCount(0);
});
