// Tennis scoring as a pure reducer. Players are 0 and 1.
export type Player = 0 | 1;
/** A completed set: games won and tie-break points (null when the set had no tie-break). */
export type SetScore = { games: [number, number]; tiebreak: [number, number] | null };
export type Match = {
  points: [number, number];
  games: [number, number];
  sets: [number, number];
  history: SetScore[]; // completed sets, in order (scoreboard columns)
  server: Player; // server of the current point
  gameServer: Player; // server of the current game (or first server of the tie-break)
  tiebreak: boolean;
  setsToWin: number;
  winner: Player | null;
};

export function newMatch(setsToWin = 1, server: Player = 0): Match {
  return { points: [0, 0], games: [0, 0], sets: [0, 0], history: [], server, gameServer: server, tiebreak: false, setsToWin, winner: null };
}

const other = (p: Player): Player => (p === 0 ? 1 : 0);

export function pointTo(m: Match, p: Player): Match {
  if (m.winner !== null) return m;
  const n: Match = { ...m, points: [...m.points], games: [...m.games], sets: [...m.sets] };
  const o = other(p);
  n.points[p]++;
  const target = n.tiebreak ? 7 : 4;
  if (n.points[p] < target || n.points[p] - n.points[o] < 2) {
    if (n.tiebreak) {
      const played = n.points[0] + n.points[1];
      n.server = Math.floor((played + 1) / 2) % 2 === 0 ? n.gameServer : other(n.gameServer);
    }
    return n;
  }
  const wasTiebreak = n.tiebreak;
  const tiebreakPoints: [number, number] | null = wasTiebreak ? [n.points[0], n.points[1]] : null;
  n.points = [0, 0];
  n.games[p]++;
  n.gameServer = other(n.gameServer);
  n.server = n.gameServer;
  if (wasTiebreak || (n.games[p] >= 6 && n.games[p] - n.games[o] >= 2)) {
    n.sets[p]++;
    n.history = [...m.history, { games: [n.games[0], n.games[1]], tiebreak: tiebreakPoints }];
    n.games = [0, 0];
    n.tiebreak = false;
    if (n.sets[p] === n.setsToWin) n.winner = p;
  } else if (n.games[0] === 6 && n.games[1] === 6) {
    n.tiebreak = true;
  }
  return n;
}

/** Serving side for the next point: 0 = right (deuce) court, 1 = left (ad) court. */
export function serveSide(m: Match): 0 | 1 {
  const played = m.points[0] + m.points[1];
  if (m.tiebreak) {
    // Tie-break: first point from the right, then two points ad, two deuce, and so on.
    if (played === 0) return 0;
    return (Math.floor((played + 1) / 2) % 2) as 0 | 1;
  }
  return (played % 2) as 0 | 1;
}

/** One player's point cell for the scoreboard: 0/15/30/40, AD, or the raw tie-break points. */
export function playerPointLabel(m: Match, p: Player): string {
  if (m.tiebreak) return String(m.points[p]);
  const [a, b] = m.points;
  if (a >= 3 && b >= 3) return m.points[p] > m.points[other(p)] ? 'AD' : '40';
  return ['0', '15', '30', '40'][m.points[p]]!;
}

export function pointLabel(m: Match): string {
  const [a, b] = m.points;
  if (m.tiebreak) return `${a}-${b}`;
  if (a >= 3 && b >= 3) return a === b ? 'Parità' : `Vantaggio ${a > b ? 1 : 2}`;
  const names = ['0', '15', '30', '40'];
  return `${names[a]}-${names[b]}`;
}
