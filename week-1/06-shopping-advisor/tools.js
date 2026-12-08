import { tool } from "langchain";
import { z } from "zod";
import { calculateBundle, checkStock, filterProducts, searchProduct } from "./catalogue.js";

const productName = z.string().min(1).describe("Product name, for example ASUS Vivobook");

export const searchProductTool = tool((input) => JSON.stringify(searchProduct(input.productName)), {
  name: "search_product",
  description: "Look up a named product in OUR STORE: store price, category, RAM and stock.",
  schema: z.object({ productName }),
});

export const filterProductsTool = tool((input) => JSON.stringify(filterProducts(input)), {
  name: "filter_products",
  description:
    "List OUR STORE's products in one category, optionally by budget and RAM. Includes out-of-stock items unless inStockOnly is true.",
  schema: z.object({
    category: z.string().min(1).describe("Store category: laptop or accessories"),
    maxPrice: z.number().min(0).optional().describe("Maximum price in INR, inclusive"),
    minRamGB: z.number().min(1).optional().describe("Minimum RAM in GB, for laptops only"),
    inStockOnly: z.boolean().optional().describe("Set true when recommending something to buy; leave out when listing"),
  }),
});

export const checkStockTool = tool((input) => JSON.stringify(checkStock(input.productName)), {
  name: "check_stock",
  description: "Check whether a named product is available in OUR STORE right now.",
  schema: z.object({ productName }),
});

export const calculateBundleTool = tool((input) => JSON.stringify(calculateBundle(input)), {
  name: "calculate_bundle",
  description: "Calculate the combined store price of several selected products and check it against a budget.",
  schema: z.object({
    items: z
      .array(z.object({ productName, quantity: z.int().min(1).max(100).describe("Number of units") }))
      .min(1),
    budget: z.number().min(0).optional().describe("Total budget in INR"),
  }),
});

export const storeTools = [searchProductTool, filterProductsTool, checkStockTool, calculateBundleTool];
