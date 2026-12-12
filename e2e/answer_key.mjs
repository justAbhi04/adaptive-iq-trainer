// Reads question metas (one JSON object per line) on stdin and prints the index of the
// correct option for each, using the same generator code as the app. Used only by the
// end-to-end tests and the screenshot script, never by the app itself.
import { createInterface } from 'node:readline';
import { genQ } from '../frontend/src/generators/index.js';

const rl = createInterface({ input: process.stdin });
rl.on('line', (line) => {
  try {
    const q = genQ(JSON.parse(line));
    process.stdout.write(JSON.stringify({ a: q.a, n: q.o.length, area: q.c }) + '\n');
  } catch (e) {
    process.stdout.write(JSON.stringify({ error: String(e) }) + '\n');
  }
});
