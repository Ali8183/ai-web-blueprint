import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const catalogPath = path.join(repoRoot, "templates", "catalog.json");

const ALLOWED_LICENSES = new Set(["MIT", "Apache-2.0", "BSD-3-Clause", "ISC", "CC0-1.0"]);
const ALLOWED_PRESETS = new Set([
  "fullstack-web-app",
  "static-site",
  "existing-project",
  "python-fastapi-ai",
]);
const REQUIRED_CATEGORIES = [
  "saas-landing",
  "admin-analytics-dashboard",
  "multi-tenant-workspace-crud",
  "ecommerce-storefront",
  "portfolio-agency-brand",
  "docs-knowledge-base-blog",
  "booking-studio-local-business",
  "ai-chat-prompt-ui",
  "directory-marketplace",
  "corporate-b2b",
];

test("templates/catalog.json is valid JSON with required schema and >= 15 entries", () => {
  const raw = fs.readFileSync(catalogPath, "utf8");
  const catalog = JSON.parse(raw);

  assert.equal(typeof catalog.schema_version, "string");
  assert.match(catalog.updated_at, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Array.isArray(catalog.templates), "templates must be an array");
  assert.ok(
    catalog.templates.length >= 15,
    `Expected at least 15 catalog templates, found ${catalog.templates.length}`
  );

  const seenIds = new Set();
  const seenCategories = new Set();

  for (const entry of catalog.templates) {
    assert.ok(entry.id && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id), `Invalid kebab-case id: ${entry.id}`);
    assert.ok(!seenIds.has(entry.id), `Duplicate template id: ${entry.id}`);
    seenIds.add(entry.id);

    assert.ok(typeof entry.name === "string" && entry.name.trim().length > 0, `Missing name for ${entry.id}`);
    assert.ok(
      REQUIRED_CATEGORIES.includes(entry.category),
      `Invalid category "${entry.category}" on ${entry.id}`
    );
    seenCategories.add(entry.category);

    assert.ok(Array.isArray(entry.tags) && entry.tags.length >= 3, `Expected >= 3 tags on ${entry.id}`);
    assert.ok(typeof entry.best_for === "string" && entry.best_for.trim().length > 0, `Missing best_for on ${entry.id}`);
    assert.ok(typeof entry.avoid_for === "string" && entry.avoid_for.trim().length > 0, `Missing avoid_for on ${entry.id}`);

    assert.ok(
      Array.isArray(entry.preset_compatibility) && entry.preset_compatibility.length >= 1,
      `Missing preset_compatibility on ${entry.id}`
    );
    for (const preset of entry.preset_compatibility) {
      assert.ok(ALLOWED_PRESETS.has(preset), `Invalid preset "${preset}" on ${entry.id}`);
    }

    assert.ok(
      typeof entry.source_url === "string" && entry.source_url.startsWith("https://"),
      `Invalid source_url on ${entry.id}`
    );
    if (entry.demo_url !== null && entry.demo_url !== undefined) {
      assert.ok(
        typeof entry.demo_url === "string" && entry.demo_url.startsWith("https://"),
        `Invalid demo_url on ${entry.id}`
      );
    }

    assert.ok(
      ALLOWED_LICENSES.has(entry.license),
      `Disallowed or unverified license "${entry.license}" on ${entry.id}`
    );
    assert.match(
      entry.license_verified_date,
      /^\d{4}-\d{2}-\d{2}$/,
      `Invalid license_verified_date on ${entry.id}`
    );

    assert.ok(entry.visual_direction && typeof entry.visual_direction === "object", `Missing visual_direction on ${entry.id}`);
    assert.ok(typeof entry.visual_direction.tone === "string" && entry.visual_direction.tone.length > 0);
    assert.ok(typeof entry.visual_direction.typography === "string" && entry.visual_direction.typography.length > 0);
    assert.ok(typeof entry.visual_direction.density === "string" && entry.visual_direction.density.length > 0);
    assert.ok(Array.isArray(entry.visual_direction.color_modes) && entry.visual_direction.color_modes.length >= 1);

    assert.ok(
      entry.adaptation_strategy &&
        entry.adaptation_strategy.mode === "layout-and-tokens-only" &&
        typeof entry.adaptation_strategy.notes === "string" &&
        entry.adaptation_strategy.notes.length > 0,
      `Invalid adaptation_strategy on ${entry.id}`
    );
  }

  for (const cat of REQUIRED_CATEGORIES) {
    assert.ok(seenCategories.has(cat), `Category "${cat}" has no templates in templates/catalog.json`);
  }
});
