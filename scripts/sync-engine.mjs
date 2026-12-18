import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const engineSource = join(root, 'packages/engine/src');
const sharedSource = join(root, 'packages/shared/src');
const target = join(root, 'supabase/functions/_shared');

if (existsSync(target)) {
  rmSync(target, { recursive: true, force: true });
}
mkdirSync(join(target, 'engine'), { recursive: true });
mkdirSync(join(target, 'shared'), { recursive: true });

for (const file of readdirSync(engineSource)) {
  if (!file.endsWith('.ts')) continue;
  let content = readFileSync(join(engineSource, file), 'utf-8');
  content = content.replace(
    /from '@shesh-chal\/shared'/g,
    "from '../shared/index.ts'",
  );
  content = content.replace(
    /from '\.\/(deck|state|legal|reducer|bots|view)'/g,
    "from './$1.ts'",
  );
  writeFileSync(join(target, 'engine', file), content);
}

for (const file of readdirSync(sharedSource)) {
  if (!file.endsWith('.ts')) continue;
  let content = readFileSync(join(sharedSource, file), 'utf-8');
  content = content.replace(/from '\.\/cards'/g, "from './cards.ts'");
  writeFileSync(join(target, 'shared', file), content);
}
