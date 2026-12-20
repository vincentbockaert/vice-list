import type { Page } from 'playwright';

export interface ShowcaseScenario {
  id: string;
  title: string;
  category: string;
  caption: string;
  hero?: boolean;
  viewport?: { width: number; height: number };
  /**
   * Optional flag to reset the isolated SQLite DB to clean seed state
   * before running this scenario so order never causes drift.
   */
  resetBefore?: boolean;
  run: (page: Page, baseUrl: string) => Promise<void>;
}

export interface ShowcaseCaptureResult {
  id: string;
  title: string;
  category: string;
  caption: string;
  hero: boolean;
  file: string;
  viewport: { width: number; height: number };
  consoleErrors: string[];
  pageErrors: string[];
}

export interface ShowcaseManifest {
  generatedAt: string;
  totalScenarios: number;
  totalErrors: number;
  items: ShowcaseCaptureResult[];
}
