#!/usr/bin/env node
/**
 * skylily-env v1.0.0
 * Environment variable management
 */

import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const c = { reset: '\x1b[0m', bright: '\x1b[1m', dim: '\x1b[2m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m', magenta: '\x1b[35m' };

function findEnvFile(dir: string): string | null {
  const files = ['.env', '.env.local', '.env.development'];
  for (const f of files) {
    const path = join(dir, f);
    if (existsSync(path)) return path;
  }
  return null;
}

function parseEnv(content: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [key, ...rest] = trimmed.split('=');
    if (key) env[key.trim()] = rest.join('=').trim().replace(/^["']|["']$/g, '');
  }
  return env;
}

function formatEnv(env: Record<string, string>): string {
  return Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
}

function list(dir: string): void {
  const file = findEnvFile(dir);
  console.log(`\n${c.bright}${c.magenta}🔐 Environment${c.reset}`);
  
  if (!file) {
    console.log(`${c.dim}No .env file found${c.reset}\n`);
    return;
  }
  
  console.log(`${c.dim}File: ${file}${c.reset}\n`);
  const env = parseEnv(readFileSync(file, 'utf8'));
  
  for (const [key, value] of Object.entries(env)) {
    const masked = value.length > 8 ? value.slice(0, 4) + '****' + value.slice(-4) : '****';
    console.log(`  ${c.cyan}${key}${c.reset}=${c.dim}${masked}${c.reset}`);
  }
  console.log(`\n  ${c.dim}${Object.keys(env).length} variables${c.reset}\n`);
}

function get(dir: string, key: string, show: boolean): void {
  const file = findEnvFile(dir);
  if (!file) { console.log(`${c.red}No .env file${c.reset}`); return; }
  const env = parseEnv(readFileSync(file, 'utf8'));
  if (key in env) console.log(show ? env[key] : '****');
  else console.log(`${c.dim}(not set)${c.reset}`);
}

function set(dir: string, key: string, value: string): void {
  const file = findEnvFile(dir) || join(dir, '.env');
  const env = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
  env[key] = value;
  writeFileSync(file, formatEnv(env));
  console.log(`${c.green}✓${c.reset} Set ${key}`);
}

function remove(dir: string, key: string): void {
  const file = findEnvFile(dir);
  if (!file) { console.log(`${c.red}No .env file${c.reset}`); return; }
  const env = parseEnv(readFileSync(file, 'utf8'));
  if (key in env) {
    delete env[key];
    writeFileSync(file, formatEnv(env));
    console.log(`${c.green}✓${c.reset} Removed ${key}`);
  } else console.log(`${c.yellow}Not found: ${key}${c.reset}`);
}

const args = process.argv.slice(2);
if (args.includes('--version') || args.includes('-V')) { console.log('sky-env v1.0.0'); process.exit(0); }
if (args.includes('--help') || args.includes('-h') || args.length === 0) {
  console.log(`\n${c.magenta}🔐 sky-env${c.reset} - Environment management\n\nUsage:\n  sky-env list              List variables (masked)\n  sky-env get KEY           Get value (masked)\n  sky-env get KEY --show    Get value (visible)\n  sky-env set KEY VALUE     Set variable\n  sky-env rm KEY            Remove variable\n`);
  process.exit(0);
}

const cmd = args[0];
const dir = process.cwd();
switch (cmd) {
  case 'list': case 'ls': list(dir); break;
  case 'get': get(dir, args[1], args.includes('--show')); break;
  case 'set': set(dir, args[1], args.slice(2).join(' ')); break;
  case 'rm': case 'remove': remove(dir, args[1]); break;
  default: list(dir);
}
