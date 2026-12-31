import test from 'node:test';
import assert from 'node:assert/strict';
import { matchState } from '../score.mjs';

const mk = (a, b) => {
  const pts = [];
  while (a || b) { if (a) { pts.push(0); a--; } if (b) { pts.push(1); b--; } }
  return pts;
};
const st = (a, b, target = 11, firstServer = 0) => matchState({ points: mk(a, b), target, firstServer });

test('castig la 11 cu diferenta de 2', () => {
  assert.equal(st(10, 0).winner, null);
  assert.equal(st(11, 9).winner, 0);
  assert.equal(st(9, 11).winner, 1);
  assert.equal(st(11, 10).winner, null);
  assert.equal(st(12, 10).winner, 0);
  assert.equal(st(14, 15).winner, null);
});
test('castig la 21 cu diferenta de 2', () => {
  assert.equal(st(11, 0, 21).winner, null);
  assert.equal(st(21, 19, 21).winner, 0);
  assert.equal(st(21, 20, 21).winner, null);
  assert.equal(st(20, 22, 21).winner, 1);
});
test('doar seturi: numara fara limita, castigator sau serviciu', () => {
  assert.deepEqual(st(30, 2, 'sets'), { score: [30, 2], winner: null, server: null });
});
test('serviciul la 11: cate 2, apoi cate 1 de la 10-10', () => {
  assert.deepEqual([[0,0],[1,0],[1,1],[2,1],[2,2]].map(([a,b]) => st(a,b).server), [0,0,1,1,0]);
  assert.deepEqual([[10,9],[10,10],[11,10],[11,11]].map(([a,b]) => st(a,b).server), [1,0,1,0]);
  assert.equal(st(0, 0, 11, 1).server, 1);
});
test('serviciul la 21: cate 5, apoi cate 1 de la 20-20', () => {
  assert.deepEqual([[2,2],[3,2],[5,4],[5,5]].map(([a,b]) => st(a,b,21).server), [0,1,1,0]);
  assert.deepEqual([[20,19],[20,20],[21,20]].map(([a,b]) => st(a,b,21).server), [1,0,1]);
});
