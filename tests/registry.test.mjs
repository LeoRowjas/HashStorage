import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { chromium } from "playwright";

// Run after npm run chain, npm run deploy and npm start in a local development environment.
const url = "http://127.0.0.1:" + (process.env.TEST_PORT || "3000");
const digest = (bytes) => "0x" + createHash("sha256").update(bytes).digest("hex");

test("registers only after approval and distinguishes content from file names", async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.addInitScript({ path: "tests/local-wallet.js" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const bytes = Buffer.from("Акт " + randomUUID());
  const choose = (name, buffer = bytes) =>
    page.locator("input[type=file]").setInputFiles({ name, buffer, mimeType: "text/plain" });
  const text = (value) => page.getByText(value, { exact: true });
  await page.goto(url);
  await page.locator(".chain .online").waitFor();
  await choose("Акт.txt");
  await text(digest(bytes)).waitFor();
  await text("Хеш не найден").waitFor();
  await text("Зарегистрировать хеш").click();
  await page.locator("header .primary").click();
  await page.locator("header .account").waitFor();
  await text("Сеть Hardhat").waitFor();
  await page.evaluate(() => (window.unauthorized = true));
  await text("Зарегистрировать хеш").click();
  await page.getByText(/Кошелёк не разрешил операцию/).waitFor();
  await page.evaluate(() => (window.unauthorized = false));
  await page.evaluate(() => (window.rejectSignature = true));
  await text("Зарегистрировать хеш").click();
  await text("Подпись отклонена. Транзакция не отправлена.").waitFor();
  await page.evaluate(() => (window.rejectSignature = false));
  await text("Зарегистрировать хеш").click();
  await text("Хеш зарегистрирован").waitFor();
  assert.match(await page.locator(".panel").last().locator("code").innerText(), /^0x[0-9a-f]{64}$/);
  await text("Проверить запись").click();
  await text("Совпадение найдено").waitFor();
  await text("Регистрация").click();
  await text("Хеш уже зарегистрирован").waitFor();
  assert.equal(await text("Зарегистрировать хеш").count(), 0);
  await text("Проверка").click();
  await page.getByLabel("Убрать файл").click();
  await choose("Переименован.txt");
  await text("Совпадение найдено").waitFor();
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.getByLabel("Убрать файл").click();
  const altered = Buffer.from(bytes);
  altered[altered.length - 1] ^= 1;
  await choose("Акт.txt", altered);
  await text(digest(altered)).waitFor();
  await text("Хеш не найден").waitFor();
  assert.deepEqual(errors, []);
});

test("verification works without a wallet and missing extension is explained", async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(url);
  await page.locator(".chain .online").waitFor();
  await page.locator("input[type=file]").setInputFiles({
    name: "empty.txt",
    mimeType: "text/plain",
    buffer: Buffer.alloc(0),
  });
  await page.getByText(digest("")).waitFor();
  await page.locator("header .primary").click();
  await page.getByText(/Установите расширение MetaMask/).waitFor();
});
