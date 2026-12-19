import type { LanguageModel } from "ai" with { "resolution-mode": "import" };

import type { AIModelConfig, AIProvider } from "./model.js";

export class GoogleProvider implements AIProvider {
  readonly name = "google" as const;

  async getModel(config: AIModelConfig): Promise<LanguageModel> {
    const { google } = await import("@ai-sdk/google");

    return google(config.model) as LanguageModel;
  }
}
