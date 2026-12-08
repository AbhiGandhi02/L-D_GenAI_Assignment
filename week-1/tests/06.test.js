import assert from "node:assert/strict";
import test from "node:test";
import { fakeModel } from "langchain";
import { createApp } from "../06-shopping-advisor/app.js";
import { calculateBundle, checkStock, filterProducts, searchProduct } from "../06-shopping-advisor/catalogue.js";
import { calculateBundleTool, filterProductsTool } from "../06-shopping-advisor/tools.js";
import { ai, fakeSearch, post, silent } from "./helpers.js";

const names = (result) => result.products.map((product) => product.name);

test("06 product lookup and stock", () => {
  assert.equal(searchProduct("macbook air").products[0].price, 90000);
  assert.deepEqual(names(searchProduct("vivobook")), ["ASUS Vivobook"]);
  for (const name of ["PlayStation", " ", "a"]) assert.equal(searchProduct(name).found, false);
  assert.equal(checkStock("Dell Inspiron").products[0].inStock, false);
});

test("06 filters by category, inclusive price and RAM", () => {
  assert.deepEqual(names(filterProducts({ category: "Laptops", maxPrice: 60000 })), ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);
  assert.deepEqual(names(filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 })), ["ASUS Vivobook", "Dell Inspiron"]);
  assert.deepEqual(names(filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16, inStockOnly: true })), ["ASUS Vivobook"]);
  assert.equal(filterProducts({ category: "accessory" }).count, 2);
  assert.equal(filterProducts({ category: "accessories", minRamGB: 8 }).count, 0);
  assert.equal(filterProducts({ category: "laptop", minRamGB: 64 }).count, 0);
});

test("06 bundle totals, stock and budget", () => {
  const items = ["ASUS Vivobook", "Logitech Mouse", "Mechanical Keyboard"].map((productName) => ({ productName, quantity: 1 }));
  const bundle = calculateBundle({ items, budget: 60000 });
  assert.equal(bundle.total, 60000);
  assert.equal(bundle.withinBudget, true);
  assert.equal(calculateBundle({ items: [{ productName: "Dell Inspiron", quantity: 1 }] }).purchasable, false);
  const twice = { productName: "MacBook Air", quantity: 2 }; // 4 in total, only 3 in stock
  assert.equal(calculateBundle({ items: [twice, twice] }).purchasable, false);
  assert.equal(calculateBundle({ items: [{ productName: "Nope", quantity: 1 }] }).valid, false);
});

test("06 tools reject invalid input", async () => {
  await assert.rejects(filterProductsTool.invoke({ category: "laptop", maxPrice: -1 }));
  await assert.rejects(filterProductsTool.invoke({ category: "laptop", maxPrice: Infinity }));
  await assert.rejects(filterProductsTool.invoke({ category: "laptop", minRamGB: 0 }));
  await assert.rejects(calculateBundleTool.invoke({ items: [{ productName: "MacBook Air", quantity: 1.5 }] }));
});

test("06 combines store and web tools and strips unretrieved links", async () => {
  const logs = [];
  const llm = fakeModel()
    .respondWithTools([{ name: "search_product", args: { productName: "ASUS Vivobook" } }])
    .respondWithTools([{ name: "tavily_search", args: { query: "price" } }])
    .respond(ai("Store INR 55,000; https://shop.example/1 ; https://fake.example"));
  const searchTool = fakeSearch({ results: [{ url: "https://shop.example/1" }] });
  const { status, body } = await post(createApp({ llm, searchTool, log: (l) => logs.push(l) }), "/shopping/chat", { prompt: "compare" });
  assert.equal(status, 200);
  assert.equal(body.response, "Store INR 55,000; https://shop.example/1 ; [unverified link removed]");
  assert.equal(logs.filter((line) => line.startsWith("[tool call]")).length, 2);
});

test("06 allows a direct answer, 400 and 502", async () => {
  const send = (llm, body) => post(createApp({ llm, searchTool: fakeSearch({}), log: silent }), "/shopping/chat", body);
  assert.equal((await send(fakeModel().respond(ai("An OS...")), { prompt: "What is an OS?" })).status, 200);
  assert.equal((await send(fakeModel(), { prompt: 1 })).status, 400);
  assert.equal((await send(fakeModel().alwaysThrow(new Error("down")), { prompt: "x" })).status, 502);
});
