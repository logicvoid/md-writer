import { inTauri } from "./platform";

test("inTauri is false in jsdom", () => {
  expect(inTauri()).toBe(false);
});
