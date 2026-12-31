// Reguli pure: totul se deduce din lista de puncte (0 = jucatorul A, 1 = jucatorul B).
export function matchState({ points, target, firstServer }) {
  const score = [0, 0];
  for (const p of points) score[p]++;
  if (target === 'sets') return { score, winner: null, server: null }; // doar numaram seturile castigate
  const [a, b] = score;
  const winner = Math.max(a, b) >= target && Math.abs(a - b) >= 2 ? (a > b ? 0 : 1) : null;

  // Serviciul: 2 puncte la 11, 5 puncte la 21; de la egalitate (10-10 / 20-20) cate unul.
  const turn = target === 21 ? 5 : 2;
  const deuceStart = 2 * (target - 1);
  const total = a + b;
  const deuce = a >= target - 1 && b >= target - 1;
  const turns = deuce ? deuceStart / turn + (total - deuceStart) : Math.floor(total / turn);
  return { score, winner, server: (firstServer + turns) % 2 };
}
