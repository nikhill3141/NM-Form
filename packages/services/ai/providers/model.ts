import type { LanguageModel } from "ai" with { "resolution-mode": "import" };

export type AIProviderName = "google";

export interface AIModelConfig {
  provider: AIProviderName;
  model: string;
}

export interface AIProvider {
  readonly name: AIProviderName;

  getModel(config: AIModelConfig): Promise<LanguageModel>;
}
