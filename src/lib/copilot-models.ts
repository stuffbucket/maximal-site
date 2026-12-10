// Build-time reader for the curated GitHub Copilot model catalog committed at
// `public/models/copilot.json` (generated via `pnpm run models:sync` from
// `stuffbucket/model-catalog` / `anomalyco/models.dev`).
//
// Like `src/lib/downloads.ts`, this module reads the committed JSON directly on
// disk so `astro build` never performs a live network lookup.

import rawCatalog from "../../public/models/copilot.json";

export interface CopilotCatalogModel {
  id: string;
  name: string;
  vendor: string;
  family: string | null;
  type: "chat" | "decisions" | "image";
  operation: "decisions" | "systemone" | "images" | null;
  description: string | null;
  releaseDate: string | null;
  lastUpdated: string | null;
  knowledgeCutoff: string | null;
  canonicalModelId: string | null;
  modalities: {
    input: string[];
    output: string[];
  };
  limits: {
    contextTokens: number | null;
    inputTokens: number | null;
    outputTokens: number | null;
  };
  capabilities: {
    vision: boolean;
    toolCalls: boolean;
    reasoning: boolean;
    structuredOutput: boolean;
    attachments: boolean;
  };
}

export interface CopilotCatalogDocument {
  schemaVersion: 2;
  provider: {
    id: string;
    name: string;
    sourceRepository: string;
    upstreamRepository: string;
    operationSourceRepository: string;
  };
  count: number;
  models: CopilotCatalogModel[];
}

export interface EditorialVendorGroup {
  icon: "claude" | "openai" | "gemini";
  glyph: string;
  headline: string;
  note: string;
  tiers: string;
  flagship: CopilotCatalogModel;
  models: CopilotCatalogModel[];
}

export function getCopilotCatalog(): CopilotCatalogDocument {
  return rawCatalog as CopilotCatalogDocument;
}

export function formatTokensCompact(n: number | null): string {
  if (!n || n <= 0) return "";
  if (n >= 1_000_000) return `${Math.round(n / 100_000) / 10}M context`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K context`;
  return `${n} tokens`;
}

/**
 * Group the sanitized catalog for the landing page without pinning model ids or
 * version numbers in the component. The editorial vendor buckets stay stable;
 * the models, labels, and generation glyphs come from the synced catalog.
 */
export function getEditorialModelGroups(): EditorialVendorGroup[] {
  const { models } = getCopilotCatalog();
  const sorted = models.filter((model) => model.type === "chat").sort((a, b) => {
    const date = (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "");
    return date || a.name.localeCompare(b.name, "en", { numeric: true });
  });
  const select = (vendors: string[], limit: number): CopilotCatalogModel[] =>
    sorted.filter((model) => vendors.includes(model.vendor)).slice(0, limit);
  const glyph = (group: CopilotCatalogModel[], fallback: string): string =>
    group
      .map((model) => model.name.match(/\b(\d+)(?:\.\d+)?\b/)?.[1])
      .find((value): value is string => Boolean(value)) ?? fallback;
  const names = (group: CopilotCatalogModel[]): string =>
    group.map((model) => model.name).join(" · ");

  const anthropicModels = select(["Anthropic"], 4);
  const openaiModels = select(["OpenAI"], 5);
  const frontierOthers = select(["Google", "xAI", "Moonshot AI", "Microsoft"], 4);
  const fallback = sorted[0];

  return [
    {
      icon: "claude",
      glyph: glyph(anthropicModels, "A"),
      headline: "Anthropic Claude",
      note: "Opus, Sonnet, and Haiku models for long-horizon coding, reasoning, and writing.",
      tiers: names(anthropicModels),
      flagship: anthropicModels[0] ?? fallback,
      models: anthropicModels,
    },
    {
      icon: "openai",
      glyph: glyph(openaiModels, "O"),
      headline: "OpenAI",
      note: "Models for reasoning, coding, visual analysis, and fast everyday work.",
      tiers: names(openaiModels),
      flagship: openaiModels[0] ?? fallback,
      models: openaiModels,
    },
    {
      icon: "gemini",
      glyph: glyph(frontierOthers, "+"),
      headline: "More frontier models",
      note: "Large-context reasoning and fast synthesis from the other providers in Copilot’s catalog.",
      tiers: names(frontierOthers),
      flagship: frontierOthers[0] ?? fallback,
      models: frontierOthers,
    },
  ];
}
