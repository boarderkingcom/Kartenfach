const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
let nextId = 0;
const context = vm.createContext({
  console,
  crypto: { randomUUID: () => `test-${++nextId}` },
  document: {
    addEventListener() {},
    querySelector() { return null; },
    createElement() { return { style: {} }; },
    head: { appendChild() {} },
    body: { appendChild() {} }
  },
  window: {
    addEventListener() {},
    matchMedia() { return { matches: false }; },
    devicePixelRatio: 1
  },
  navigator: { userAgent: '' },
  localStorage: { getItem() { return null; }, setItem() {} },
  indexedDB: { open() { return {}; } },
  location: { href: 'https://example.test/', origin: 'https://example.test', pathname: '/', hash: '' },
  history: { state: null, replaceState() {}, pushState() {} },
  URL,
  TextEncoder,
  TextDecoder,
  atob,
  btoa,
  setTimeout,
  clearTimeout
});

for (const file of ['design.js', 'app.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}

const evaluate = code => vm.runInContext(code, context);
const validPng = 'data:image/png;base64,AA==';
const attack = 'x" onerror="alert(1)';

async function main() {
  const brandCard = evaluate(`newCard(${JSON.stringify({ name: 'Payback' })})`);
  assert.equal(brandCard.color, '#0046AA');
  assert.equal(brandCard.front, null);

  const customColor = evaluate(`newCard(${JSON.stringify({ name: 'Payback', color: '#123456' })})`);
  assert.equal(customColor.color, '#123456');
  const shortColor = evaluate(`newCard(${JSON.stringify({ name: 'Payback', color: '#abc' })})`);
  assert.equal(shortColor.color, '#aabbcc');
  const plainCard = evaluate(`newCard(${JSON.stringify({ name: 'Payback', design: 'plain' })})`);
  assert.equal(plainCard.design, 'plain');
  assert.equal(evaluate(`cardDesign(${JSON.stringify(plainCard)}).motif`), null);

  const validImage = evaluate(`newCard(${JSON.stringify({ name: 'Payback', front: validPng })})`);
  assert.equal(validImage.front, validPng);

  const malicious = evaluate(`newCard(${JSON.stringify({
    name: 'Payback', color: 'red;position:fixed', front: attack, back: attack,
    design: '__proto__', palette: ['#0046AA', attack], stores: 'invalid'
  })})`);
  assert.equal(malicious.color, '#0046AA');
  assert.equal(malicious.front, null);
  assert.equal(malicious.back, null);
  assert.equal(malicious.design, 'auto');
  assert.deepEqual(Array.from(malicious.palette), ['#0046AA']);
  assert.deepEqual(Array.from(malicious.stores), []);

  const backup = evaluate(`cardsFromBackup(${JSON.stringify({
    kartenfach: 1,
    cards: [{ name: 'Payback', number: '123', front: attack, color: attack }]
  })})`);
  assert.equal(backup.length, 1);
  assert.equal(backup[0].front, null);
  assert.equal(backup[0].color, '#0046AA');
  const validBackup = evaluate(`cardsFromBackup(${JSON.stringify({
    kartenfach: 1,
    cards: [{ name: 'Payback', number: '123', label: '123', notes: 'Notiz', design: 'wave',
      front: validPng, back: validPng, favorite: true, useCount: 4, lastUsed: 123,
      stores: [{ lat: 52.5, lon: 13.4, name: 'Filiale' }], createdAt: 123, palette: ['#0046AA'] }]
  })})`);
  assert.equal(validBackup[0].notes, 'Notiz');
  assert.equal(validBackup[0].design, 'wave');
  assert.equal(validBackup[0].front, validPng);
  assert.equal(validBackup[0].back, validPng);
  assert.equal(validBackup[0].favorite, true);
  assert.equal(validBackup[0].useCount, 4);
  assert.equal(validBackup[0].stores[0].name, 'Filiale');
  assert.throws(() => evaluate(`cardsFromBackup(${JSON.stringify({ cards: {} })})`));
  assert.throws(() => evaluate(`cardsFromBackup(${JSON.stringify({ kartenfach: 2, cards: [] })})`));

  const wallet = evaluate(`walletCardHTML(${JSON.stringify({
    ...brandCard, id: 'card-1', number: '123', format: 'none', front: attack
  })})`);
  assert.equal(wallet.includes('onerror='), false);
  assert.equal(wallet.includes('javascript:'), false);
  assert.equal(wallet.includes('#0046AA'), true);

  const escapedId = evaluate(`walletCardHTML(${JSON.stringify({
    ...brandCard, id: attack, number: '123'
  })})`);
  assert.equal(escapedId.includes('data-open="x" onerror='), false);
  assert.equal(escapedId.includes('&quot;'), true);

  const malformedWallet = evaluate(`walletCardHTML(${JSON.stringify({
    ...brandCard, id: 'card-2', design: '__proto__', palette: 'invalid', stores: {}
  })})`);
  assert.equal(typeof malformedWallet, 'string');

  context.testSlot = { innerHTML: 'unchanged' };
  evaluate(`fillCode(testSlot, ${JSON.stringify({ format: 'none', number: '', front: attack })})`);
  assert.equal(context.testSlot.innerHTML, 'unchanged');
  evaluate(`fillCode(testSlot, ${JSON.stringify({ format: 'none', number: '', front: validPng })})`);
  assert.equal(context.testSlot.innerHTML.includes(validPng), true);
  assert.doesNotThrow(() => evaluate(`openViewer(${JSON.stringify(attack)})`));

  const sharedPayload = { v: 1, cards: [{ n: 'Payback', k: '123', c: attack, p: ['#0046AA', attack], d: '__proto__' }] };
  const sharedCode = 'j' + Buffer.from(JSON.stringify(sharedPayload)).toString('base64url');
  const shared = await evaluate(`decodeShare(${JSON.stringify(sharedCode)})`);
  assert.equal(shared[0].color, '#0046AA');
  assert.equal(shared[0].design, 'auto');
  assert.deepEqual(Array.from(shared[0].palette), ['#0046AA']);

  console.log('OK Sicherheit, Import und Wallet-Farben');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
