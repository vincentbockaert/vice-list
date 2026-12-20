import type { Page } from 'playwright';
import type { ShowcaseScenario } from './types.ts';

async function waitForUiSettled(page: Page): Promise<void> {
  await page.evaluate(async () => {
    if (document.fonts) {
      await document.fonts.ready;
    }
    const imgs = Array.from(document.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            })
      )
    );
  });
  await page.waitForTimeout(350);
}

async function waitForLeafletTiles(page: Page): Promise<void> {
  await page.waitForSelector('.leaflet-tile-loaded', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1100);
}

/**
 * Declarative, extendable registry of all Vice List showcase states.
 * To add a new feature or UI state, append a new ShowcaseScenario object here
 * and run `npm run showcase`.
 */
export const SHOWCASE_SCENARIOS: ShowcaseScenario[] = [
  {
    id: '01-today-runs',
    title: "Today's Runs & Leonida HUD",
    category: 'Core Workspace',
    caption:
      'GTA 6 / Vice City inspired mission tracker featuring Wanted Star priorities, subtasks, contact appreciation badges, Player Profile card, and a live corner GPS Radar widget.',
    hero: true,
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
    },
  },
  {
    id: '02-mission-passed-hud',
    title: 'Mission Passed & Phase-Up HUD',
    category: 'Gamification & HUD',
    caption:
      'Completing a mission for The Boss triggers the iconic "MISSION PASSED! / RESPECT +" banner and the "THE BOSS WILL APPRECIATE THIS. • PHASE UP!" HUD toast as they advance from 1/4 Street Thug to 2/4 Made Associate.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      // Complete first task ("Ship Q4 proposal deck before sunset" -> The Boss, 22% -> 37% Phase Up!)
      const firstCompleteBtn = page
        .locator('button[aria-label="Complete mission"]')
        .first();
      await firstCompleteBtn.click();
      // Wait for both Mission Passed banner and the 260ms-delayed Appreciation HUD toast to animate in
      await page.waitForSelector('text=MISSION PASSED!', { timeout: 4000 });
      await page.waitForSelector('text=PHASE UP!', { timeout: 4000 });
      await page.waitForTimeout(450);
    },
  },
  {
    id: '03-tactical-map',
    title: 'Tactical Neon-Noir Map & GPS Route',
    category: 'Location & Routing',
    caption:
      'Full-screen Leaflet map styled in Vice City neon-noir using free OpenStreetMap tiles (zero API keys), pulsing numbered mission blips, neon magenta GPS waypoint route line with live km/mi distance, and interactive Mission Briefing popups.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      await page.getByRole('button', { name: /Tactical Map/i }).click();
      await waitForLeafletTiles(page);
      // Click first mission in GPS Waypoints panel to open the Mission Briefing card
      await page.locator('text=Ship Q4 proposal deck before sunset').first().click();
      await page.waitForSelector('text=MISSION BRIEFING', { timeout: 4000 });
      await page.waitForTimeout(800);
    },
  },
  {
    id: '04-crew-dossiers',
    title: 'Crew Dossiers & 4-Phase Relationships',
    category: 'Gamification & HUD',
    caption:
      'Painted GTA 6 character dossiers with category-specific 4-phase progression bars (Romantic: Running on Empty → Hot Together; Corporate: Street Thug → Kingpin), custom phase icons, and expandable 4-phase roadmaps.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      await page.getByRole('button', { name: /Crew & Rep/i }).click();
      await waitForUiSettled(page);
      // Expand Lucia's 4 Phases roadmap so all 4 Romantic heart phases are visible
      await page.getByRole('button', { name: /4 Phases/i }).first().click();
      await page.waitForTimeout(300);
    },
  },
  {
    id: '05-avatar-studio',
    title: 'GTA 6 Character & Avatar Studio',
    category: 'Customization',
    caption:
      'Customize yourself or any crew member using 8 pre-generated GTA 6 painted key-art portraits, custom photo uploads with a GTA 6 Sunset Art Filter, 5 Leonida backdrops, and neon frame accents.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      await page.locator('button[title="Customize Your GTA 6 Character"]').click();
      await page.waitForSelector('text=GTA 6 CHARACTER STUDIO', { timeout: 4000 });
      await waitForUiSettled(page);
    },
  },
  {
    id: '06-new-mission-modal',
    title: 'New Mission Contract & Mini-Map Picker',
    category: 'Core Workspace',
    caption:
      'Quick-add modal (press Q anywhere) with interactive Wanted Star priority picker, "Who will appreciate this?" crew portraits, mission objectives checklist, and an embedded neon-noir map for pinning locations.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      await page.getByRole('button', { name: /New Mission/i }).click();
      await page.waitForSelector('text=NEW MISSION CONTRACT', { timeout: 4000 });
      await page.getByRole('button', { name: /Pin on Map/i }).click();
      await waitForLeafletTiles(page);
      // Scroll modal down slightly so both Crew selector and Location Mini-Map are nicely visible
      await page.locator('form').evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await page.waitForTimeout(450);
    },
  },
  {
    id: '07-recruit-contact',
    title: 'Recruit Crew & Relation Categories',
    category: 'Gamification & HUD',
    caption:
      'Add real-life people (Partner, Manager, Crew, Family) and choose their Relation Category to preview their unique 4-phase progression ladder and pick a GTA 6 portrait.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      await page.getByRole('button', { name: /Crew & Rep/i }).click();
      await waitForUiSettled(page);
      await page.getByRole('button', { name: /Recruit Contact/i }).click();
      await page.getByRole('button', { name: /Corporate \/ Work/i }).click();
      await waitForUiSettled(page);
    },
  },
  {
    id: '08-safehouse-settings',
    title: 'Safehouse Settings & SQLite Engine',
    category: 'Persistence & Audio',
    caption:
      'Durable local SQLite persistence (node:sqlite WAL mode) with live connection indicator, Web Audio 80s Vice-synth sound FX toggle, and one-click JSON export/import.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      await page.locator('button[title="Settings & Backup"]').click();
      await page.waitForSelector('text=Safehouse Settings', { timeout: 4000 });
      await page.waitForTimeout(300);
    },
  },
  {
    id: '09-negative-karma-hud',
    title: 'Negative Karma & Transactional Undo',
    category: 'Gamification & HUD',
    caption:
      'Abandoning an active mission linked to a contact triggers a crimson "X WILL REMEMBER THAT." negative karma toast (-6 Trust) with an instant transactional Undo (Ctrl+Z) button.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      // Hover first task and click Delete / Abandon to trigger negative karma HUD
      const firstCard = page.locator('h3:has-text("Ship Q4 proposal deck before sunset")').first();
      await firstCard.hover();
      await page.locator('button[title="Delete / Abandon mission"]').first().click();
      await page.waitForSelector('text=NEGATIVE KARMA', { timeout: 4000 });
      await page.waitForTimeout(400);
    },
  },
  {
    id: '10-heist-timer-hud',
    title: 'Heist Focus Timer HUD (+10 Speed Bonus)',
    category: 'Core Workspace',
    caption:
      'Launch a 25-minute Focus Heist from any mission card — a sleek floating GTA countdown HUD tracks progress and awards a +10 REP Speed Bonus when you finish on time.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      const firstCard = page.locator('h3:has-text("Ship Q4 proposal deck before sunset")').first();
      await firstCard.hover();
      await page.locator('button[title="Start 25m Focus Heist (+10 REP Bonus)"]').first().click();
      await page.waitForSelector('text=HEIST FOCUS RUN', { timeout: 4000 });
      await page.waitForTimeout(450);
    },
  },
  {
    id: '11-leonida-stats',
    title: 'Leonida Stats, Streaks & MVP Bond',
    category: 'Analytics & Streaks',
    caption:
      'Track consecutive daily mission streaks, 7-day neon Respect velocity, Heist Bonuses, your top MVP Crew bond, and an Operations breakdown.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      await page.getByRole('button', { name: /Leonida Stats/i }).click();
      await waitForUiSettled(page);
    },
  },
  {
    id: '12-character-screen',
    title: 'Dedicated Character Screen, 4-Phase Stance & Local AI',
    category: 'Gamification & HUD',
    caption:
      'Every crew member has a dedicated Safehouse Screen with a cinematic Duo Stage that visually transforms across Phases 1–4, editable Local AI Personality Bio (SmolLM2 Web Worker), live speech bubble, and an optional Admin Override sandbox.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      // Enable Admin Mode in Settings so the Sandbox Override bar is showcased too
      await page.locator('button[title="Settings & Backup"]').click();
      await page.waitForSelector('text=Admin / Cheat Override', { timeout: 4000 });
      await page.locator('div:has-text("Admin / Cheat Override") >> button:has-text("OFF")').first().click();
      await page.keyboard.press('Escape').catch(() => {});
      await page.locator('button:has(svg.lucide-x)').first().click();
      // Navigate to Crew -> Open Lucia's Character Screen -> Jump to 4/4 MAX Hot Together
      await page.getByRole('button', { name: /Crew & Rep/i }).click();
      await waitForUiSettled(page);
      await page.locator('button[title="Open Lucia\'s Character Screen"]').click();
      await page.waitForSelector('text=LOCAL AI PERSONALITY BIO', { timeout: 4000 });
      await page.getByRole('button', { name: '4/4 MAX (100%)' }).click();
      await waitForUiSettled(page);
    },
  },
  {
    id: '13-character-chat',
    title: 'Interactive Burner Chat & Mission Proposals',
    category: 'Gamification & HUD',
    caption:
      'Multi-turn in-character Safehouse chat persisted in SQLite with New Session / Retry controls and interactive Mission Proposal cards you can Accept straight onto your task board.',
    resetBefore: true,
    run: async (page, baseUrl) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await waitForUiSettled(page);
      await page.getByRole('button', { name: /Crew & Rep/i }).click();
      await waitForUiSettled(page);
      await page.locator('button[title="Open Lucia\'s Character Screen"]').click();
      await page.waitForSelector('text=SAFEHOUSE BURNER CHAT', { timeout: 4000 });
      await page.getByRole('button', { name: /Got a mission for me\?/i }).click();
      await page.waitForSelector('text=MISSION PROPOSAL', { timeout: 4000 });
      // Scroll slightly so the chat panel + proposal card are front and center
      await page.locator('main').evaluate((el) => {
        el.scrollTop = 360;
      });
      await page.waitForTimeout(400);
    },
  },
];
