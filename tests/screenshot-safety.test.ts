import { describe, expect, test } from "bun:test";

import {
  assertPublicScreenshotText,
  isolatedScreenshotEnvironment,
  sensitiveEnvironmentValues,
} from "../scripts/screenshot-safety.mjs";

describe("assertPublicScreenshotText", () => {
  test("accepts the approved synthetic fixture vocabulary", () => {
    expect(() =>
      assertPublicScreenshotText(
        "octocat@github.com alex.rivera@contoso.com demo@example.test /Users/you/.local/share/maximal /Users/alex/project",
      ),
    ).not.toThrow();
  });

  test("rejects an unapproved email", () => {
    expect(() => assertPublicScreenshotText("person@private-company.dev")).toThrow(
      "unapproved email address",
    );
  });

  test("rejects an unapproved home directory", () => {
    expect(() => assertPublicScreenshotText("/Users/real-person/Documents")).toThrow(
      "unapproved home-directory name",
    );
  });

  test("rejects production-shaped credentials", () => {
    expect(() =>
      assertPublicScreenshotText("github_pat_abcdefghijklmnopqrstuvwxyz123456"),
    ).toThrow("GitHub token");
    expect(() => assertPublicScreenshotText("mxl_live_abcd1234efgh")).toThrow(
      "Maximal non-demo key",
    );
  });

  test("rejects sensitive values inherited by the caller without printing them", () => {
    const secret = "private-value-1234";
    expect(() =>
      assertPublicScreenshotText(`Rendered ${secret}`, {
        sensitiveValues: [{ name: "EXAMPLE_SECRET", value: secret }],
      }),
    ).toThrow("value inherited from EXAMPLE_SECRET");
  });
});

describe("screenshot environment", () => {
  test("keeps only explicit process settings and redirects user data", () => {
    const sandbox = "/tmp/screenshot-sandbox";
    const result = isolatedScreenshotEnvironment(sandbox, {
      PATH: "/usr/bin",
      HOME: "/Users/real-person",
      GITHUB_TOKEN: "secret-token-value",
      LANG: "en_US.UTF-8",
    });

    expect(result.HOME).toBe(sandbox);
    expect(result.COPILOT_API_HOME).toStartWith(sandbox);
    expect(result).not.toHaveProperty("GITHUB_TOKEN");
  });

  test("collects secret and identity-bearing inherited values", () => {
    const values = sensitiveEnvironmentValues({
      HOME: "/Users/real-person",
      USER: "real-person",
      GITHUB_TOKEN: "secret-token-value",
      PATH: "/usr/bin",
    });

    expect(values.map(({ name }) => name)).toEqual(["HOME", "USER", "GITHUB_TOKEN"]);
  });
});
