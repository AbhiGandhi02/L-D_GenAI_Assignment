import { createStatelessMemory } from "./stateless.js";
import { createArrayMemory } from "./array.js";
import { createMapMemory } from "./map.js";

export const createMemory = {
  stateless: createStatelessMemory,
  array: createArrayMemory,
  map: createMapMemory,
};
