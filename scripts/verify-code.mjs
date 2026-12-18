import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const chapters = 'src/pages/chapters';
const text = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const normalize = value => value.trim().split('\n').map(line => line.trim()).join('\n');
let pinned = 0;

async function sourceAt(owner, repo, sha, path) {
  if (repo === 'spring-petclinic-microservices') {
    assert.equal(owner, 'spring-petclinic');
    const response = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${sha}/${path}`, {
      signal: AbortSignal.timeout(20000),
    });
    assert(response.ok, 'Community source unavailable: ' + response.status);
    return response.text();
  }
  assert(['guendeti', 'spring-projects'].includes(owner));
  return execFileSync('git', ['-C', resolve('..', repo), 'show', sha + ':' + path], { encoding: 'utf8' });
}

for (const file of readdirSync(chapters).filter(name => name.endsWith('.md'))) {
  const page = text(resolve(chapters, file));
  for (const match of page.matchAll(/^```java\n([\s\S]*?)\n```/gm)) {
    const before = page.slice(0, match.index).trimEnd().split('\n').at(-1);
    if (file === 'modular-monolith.md' && before.includes('<strong>ReminderContacts.java</strong><small>Proposed interface</small>')) {
      assert(match[1].startsWith('public interface ReminderContacts {'));
      continue;
    }
    assert(before.startsWith('<p class="code-source">'), file + ': missing source header');
    const remote = before.match(/github\.com\/([^/]+)\/(spring-petclinic(?:-microservices)?)\/blob\/([a-f0-9]{40})\/([^"#]+)#L(\d+)-L(\d+)"/);
    assert(remote, file + ': expected a pinned GitHub source');
    const [, owner, repo, sha, path, first, last] = remote;
    const root = resolve('..', repo);
    assert(path.startsWith('src/') || path.startsWith('spring-petclinic-api-gateway/src/')
      || path.startsWith('spring-petclinic-visits-service/src/'));
    assert(!path.includes('..') && path.endsWith('.java'));
    const label = file + ': ' + path + ' lines ' + first + '-' + last;
    assert(before.includes('<strong>' + path.split('/').at(-1) + '</strong>'), label);
    assert(before.includes('Lines ' + first + '–' + last + '</small>'), label);
    assert(before.includes(path.split('/').at(-1) + ' lines ' + first + ' to ' + last), label);
    const source = await sourceAt(owner, repo, sha, path);
    const lines = source.split(/\r?\n/);
    assert(+first > 0 && +first <= +last && +last <= lines.length, label);
    assert.equal(normalize(match[1]), normalize(lines.slice(first - 1, last).join('\n')), label);
    if (repo === 'spring-petclinic') {
      assert(normalize(text(resolve(root, path))).includes(normalize(match[1])), label + ' differs from local code');
    }
    pinned++;
  }
}
assert(pinned > 0);
console.log(pinned + ' pinned Java excerpts match.');
