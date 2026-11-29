import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInventoryPayload, deriveInventoryFromSnapshot } from './inventory.mjs';

test('groups aliases and retains valid scores', () => {
  const items = [{alias:'cup', confidence:0.8},{label:' cup ',score:0.6}, {name:'pen',confidence:0}];
  assert.deepEqual(deriveInventoryFromSnapshot({objects:items}), [
    {label:'cup', count:2,maxConfidence:0.8,avgConfidence:0.7},
    {label:'pen', count:1,maxConfidence:0,avgConfidence:0},
  ]);
});
test('malformed labels are normalized without throwing', () => {
  const data = deriveInventoryFromSnapshot({objects:[{alias:42,label:'cup'},{label:42},null,'  ','pen']});
  assert.deepEqual(data.map(x=>[x.label,x.count]), [['unknown',3],['cup',1],['pen',1]]);
});
test('invalid confidence does not contaminate averages', () => {
  const data = deriveInventoryFromSnapshot({objects:[NaN,Infinity,-1,1.1,0.9].map(confidence=>({label:'cup',confidence}))});
  assert.deepEqual(data,[{label:'cup',count:5,maxConfidence:0.9,avgConfidence:0.9}]);
});
test('missing or malformed object arrays produce consistent empty payloads', () => {
  for (const snapshot of [null,{}, {objects:'cup'},{objects:{length:99}}]) {
    const result = createInventoryPayload(snapshot);
    assert.equal(result.count,0);
    assert.deepEqual(result.objects,[]);
  }
});
