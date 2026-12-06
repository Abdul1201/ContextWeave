import { normalizeTitle } from "../src/shared.js";

if (normalizeTitle(" Hello ") !== "hello") {
  throw new Error("normalizeTitle fixture failed");
}
