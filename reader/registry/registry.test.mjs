import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveReference, PACKAGE } from './resolve.js';
import { buildRegistry, embedsIn, referencesIn, resolve } from './registry.mjs';

const context = {
  owner: null, paper: 'sharp-localization', packageIds: new Set(['nested-sweepout-class']),
  aliases: { 'free-boundary-min-max': { 'old-class': 'nested-sweepout-class' } },
};

test('a qualified id names its paper, never a package object of the same name', () => {
  assert.deepEqual(resolveReference('sharp-localization:nested-sweepout-class', context),
    { home: 'sharp-localization', id: 'nested-sweepout-class', part: undefined });
  const missing = resolve(buildRegistry(), 'sharp-localization:nested-sweepout-class', 'sharp-localization', 'sharp-localization');
  assert.equal(missing.status, 'missing');
});

test('a declared alias may move a qualified id to the package', () => {
  assert.deepEqual(resolveReference('free-boundary-min-max:old-class', context),
    { home: PACKAGE, id: 'nested-sweepout-class', part: undefined });
});

test('an unqualified id names the package object first', () => {
  assert.deepEqual(resolveReference('nested-sweepout-class#rules', context),
    { home: PACKAGE, id: 'nested-sweepout-class', part: 'rules' });
  assert.deepEqual(resolveReference('lem-lattice', context),
    { home: 'sharp-localization', id: 'lem-lattice', part: undefined });
});

test('the order of attributes does not change what a tag names', () => {
  for (const tag of ['<Ref to="x" view="name" />', '<Ref view="name" to="x" />', '<Ref appearance="color" view="name" to="x">t</Ref>']) {
    assert.deepEqual(referencesIn(tag), ['x'], tag);
    assert.deepEqual(embedsIn(tag), ['x'], tag);
  }
  assert.deepEqual(referencesIn('<Ref to="x">t</Ref>'), ['x']);
  assert.deepEqual(embedsIn('<Ref to="x">t</Ref>'), []);
  assert.deepEqual(referencesIn('<Embed outlineId="o" id="y">t</Embed>'), ['y']);
  assert.deepEqual(embedsIn('<Embed outlineId="o" id="y">t</Embed>'), ['y']);
  assert.deepEqual(referencesIn('$\\card{z}{\\mathcal S}$'), ['z']);
});
