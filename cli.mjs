import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { calculate } = require('./lib.js');

const NUMBER = /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/;
const readNumber = token => (NUMBER.test(token) ? Number(token) : NaN);

const args = process.argv.slice(2);
const lines = args.length ? [args.join(' ')] : createInterface({ input: process.stdin });

for await (const line of lines) {
  if (!line.trim()) continue;
  const [mode, ...rest] = line.trim().split(/\s+/);
  try {
    const values = calculate(mode, rest.map(readNumber));
    console.log('OK', ...values.map(value => String(value)));
  } catch (error) {
    console.log('ERROR', error.message);
  }
}
