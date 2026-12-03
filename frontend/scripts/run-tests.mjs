import { readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { Transform } from 'node:stream';
import { finished } from 'node:stream/promises';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';

const outDir = path.join(process.cwd(), '.test-dist');

async function collectBuiltTests(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectBuiltTests(fullPath)));
      continue;
    }

    if (/\.test\.js$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

const testFiles = await collectBuiltTests(outDir);

if (testFiles.length === 0) {
  console.error('Не найдены собранные файлы frontend-тестов в .test-dist.');
  process.exit(1);
}

function localizeTestOutput(line) {
  return line
    .replace(/^ℹ tests /, 'ℹ тестов ')
    .replace(/^ℹ suites /, 'ℹ наборов ')
    .replace(/^ℹ pass /, 'ℹ успешно ')
    .replace(/^ℹ fail /, 'ℹ упало ')
    .replace(/^ℹ cancelled /, 'ℹ отменено ')
    .replace(/^ℹ skipped /, 'ℹ пропущено ')
    .replace(/^ℹ todo /, 'ℹ запланировано ')
    .replace(/^ℹ duration_ms /, 'ℹ длительность_мс ')
    .replace(/^✖ failing tests:$/, '✖ упавшие тесты:');
}

class RussianSummaryTransform extends Transform {
  constructor() {
    super();
    this.buffer = '';
  }

  _transform(chunk, _encoding, callback) {
    this.buffer += chunk.toString();
    const lines = this.buffer.split('\n');
    this.buffer = lines.pop() ?? '';

    for (const line of lines) {
      this.push(`${localizeTestOutput(line.replace(/\r$/, ''))}\n`);
    }

    callback();
  }

  _flush(callback) {
    if (this.buffer) {
      this.push(localizeTestOutput(this.buffer.replace(/\r$/, '')));
    }

    callback();
  }
}

const stream = run({
  files: testFiles,
  concurrency: false,
  isolation: 'none',
});

stream.on('test:fail', () => {
  process.exitCode = 1;
});

const reporter = stream.compose(spec());
const localizedReporter = reporter.pipe(new RussianSummaryTransform());
localizedReporter.pipe(process.stdout, { end: false });

await finished(localizedReporter);
