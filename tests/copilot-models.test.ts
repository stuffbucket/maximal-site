import { describe, expect, test } from "bun:test";

import {
  getCopilotCatalog,
  getEditorialModelGroups,
} from "../src/lib/copilot-models";

describe("Copilot model catalog", () => {
  test("includes Maximal's built-in operation models", () => {
    const models = new Map(
      getCopilotCatalog().models.map((model) => [model.id, model]),
    );

    expect(models.get("gpt-6-luna-decisions")).toMatchObject({
      type: "decisions",
      operation: "decisions",
    });
    expect(models.get("microsoft-decision-1")).toMatchObject({
      type: "decisions",
      operation: "systemone",
    });
    expect(models.get("gpt-image-2.5-flare")).toMatchObject({
      type: "image",
      operation: "images",
    });
  });

  test("keeps operation models out of the landing's chat-model specimens", () => {
    const specimens = getEditorialModelGroups().flatMap((group) => group.models);
    expect(specimens.length).toBeGreaterThan(0);
    expect(specimens.every((model) => model.type === "chat")).toBe(true);
  });
});
