#!/usr/bin/env node
/**
 * Measures `search_opportunities` latency on the local seed data.
 *
 *   npm run bench:search
 *   npm run bench:search -- --requests 500
 *
 * The Stage 5 acceptance target is p95 < 400 ms. The script exits non-zero when
 * the target is missed, so it can be wired into CI later.
 */
import { readFileSync } from 'node:fs';

import { createClient } from '@supabase/supabase-js';

const TARGET_P95_MS = 400;
const DEFAULT_REQUESTS = 200;

function loadEnv(path = '.env.local') {
  const env = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match) continue;
    env[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
  }
  return env;
}

function argValue(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  const value = Number(process.argv[index + 1]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[index];
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local');
  process.exit(1);
}

const client = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const scenarios = [
  { name: 'default', params: {} },
  { name: 'typo scolarship', params: { q: 'scolarship' } },
  { name: 'uzbek alphabet', params: { q: 'ozbekiston' } },
  { name: 'type + funding', params: { types: ['internship'], funding: ['fully_funded'] } },
  {
    name: 'education + field',
    params: { education_levels: ['bachelor'], fields: ['engineering'] },
  },
  { name: 'deadline + mode', params: { deadline: 'month', modes: ['onsite'] } },
  { name: 'language', params: { language_test: 'ielts', language_score: 6.5 } },
  { name: 'country + verified', params: { countries: ['DE'], verified_only: true } },
  { name: 'sort newest', params: { sort: 'newest' } },
  { name: 'sort saved', params: { sort: 'saved' } },
  { name: 'page 2', params: { q: 'scholarship', sort: 'deadline', limit: 3, cursor: null } },
];

async function runOnce(params) {
  const started = performance.now();
  const { error } = await client.rpc('search_opportunities', { params });
  const elapsed = performance.now() - started;
  if (error) throw new Error(`RPC failed: ${error.message}`);
  return elapsed;
}

async function buildPageScenario() {
  const first = await client.rpc('search_opportunities', {
    params: { q: 'scholarship', sort: 'deadline', limit: 3 },
  });
  if (first.error) throw new Error(first.error.message);
  const cursor = first.data?.next_cursor ?? null;
  return scenarios.map((scenario) =>
    scenario.name === 'page 2' ? { ...scenario, params: { ...scenario.params, cursor } } : scenario,
  );
}

async function main() {
  const requests = argValue('requests', DEFAULT_REQUESTS);
  const prepared = await buildPageScenario();

  // Warm the connection, Postgres plans and the OS caches.
  for (let i = 0; i < 20; i += 1) {
    await runOnce(prepared[i % prepared.length].params);
  }

  const samples = [];
  const perScenario = new Map();
  for (let i = 0; i < requests; i += 1) {
    const scenario = prepared[i % prepared.length];
    const elapsed = await runOnce(scenario.params);
    samples.push(elapsed);
    const current = perScenario.get(scenario.name) ?? [];
    current.push(elapsed);
    perScenario.set(scenario.name, current);
  }

  const p50 = percentile(samples, 50);
  const p95 = percentile(samples, 95);
  const p99 = percentile(samples, 99);
  const max = Math.max(...samples);

  console.log(`search_opportunities latency, ${samples.length} requests`);
  console.log('scenario                 avg ms   p95 ms');
  for (const [name, values] of perScenario) {
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    console.log(
      `${name.padEnd(24)} ${average.toFixed(1).padStart(6)}   ${percentile(values, 95)
        .toFixed(1)
        .padStart(6)}`,
    );
  }
  console.log('');
  console.log(
    `p50 ${p50.toFixed(1)} ms | p95 ${p95.toFixed(1)} ms | p99 ${p99.toFixed(1)} ms | max ${max.toFixed(
      1,
    )} ms`,
  );
  console.log(`target: p95 < ${TARGET_P95_MS} ms -> ${p95 < TARGET_P95_MS ? 'PASS' : 'FAIL'}`);

  if (p95 >= TARGET_P95_MS) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
