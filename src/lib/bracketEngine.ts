/**
 * In-app bracket generation engine for single and double elimination tournaments.
 */

export interface BracketMatch {
  round: number;
  match_number: number;
  player1_id: string | null;
  player2_id: string | null;
}

/**
 * Generate single elimination bracket matches from a list of participant user IDs.
 * Participants are seeded in order. Byes are assigned when count is not a power of 2.
 */
export function generateSingleEliminationBracket(participantIds: string[]): BracketMatch[] {
  const n = participantIds.length;
  if (n < 2) return [];

  // Next power of 2
  const bracketSize = Math.pow(2, Math.ceil(Math.log2(n)));
  const totalRounds = Math.log2(bracketSize);

  // Seed participants with byes (null) for empty slots
  const seeded: (string | null)[] = [];
  for (let i = 0; i < bracketSize; i++) {
    seeded.push(i < n ? participantIds[i] : null);
  }

  // Standard seeding order for balanced bracket
  const seedOrder = generateSeedOrder(bracketSize);
  const ordered = seedOrder.map(i => seeded[i]);

  const matches: BracketMatch[] = [];
  let matchNumber = 1;

  // Round 1: pair up seeded participants
  for (let i = 0; i < ordered.length; i += 2) {
    matches.push({
      round: 1,
      match_number: matchNumber++,
      player1_id: ordered[i],
      player2_id: ordered[i + 1],
    });
  }

  // Subsequent rounds: empty matches to be filled as winners advance
  let matchesInRound = bracketSize / 4;
  for (let round = 2; round <= totalRounds; round++) {
    for (let i = 0; i < matchesInRound; i++) {
      matches.push({
        round,
        match_number: matchNumber++,
        player1_id: null,
        player2_id: null,
      });
    }
    matchesInRound = Math.max(1, matchesInRound / 2);
  }

  return matches;
}

/**
 * Generate double elimination bracket matches.
 * Creates winners bracket, losers bracket, and grand finals.
 */
export function generateDoubleEliminationBracket(participantIds: string[]): BracketMatch[] {
  const n = participantIds.length;
  if (n < 2) return [];

  const bracketSize = Math.pow(2, Math.ceil(Math.log2(n)));
  const winnersRounds = Math.log2(bracketSize);

  // Seed participants
  const seeded: (string | null)[] = [];
  for (let i = 0; i < bracketSize; i++) {
    seeded.push(i < n ? participantIds[i] : null);
  }

  const seedOrder = generateSeedOrder(bracketSize);
  const ordered = seedOrder.map(i => seeded[i]);

  const matches: BracketMatch[] = [];
  let matchNumber = 1;

  // Winners bracket round 1
  for (let i = 0; i < ordered.length; i += 2) {
    matches.push({
      round: 1,
      match_number: matchNumber++,
      player1_id: ordered[i],
      player2_id: ordered[i + 1],
    });
  }

  // Winners bracket subsequent rounds
  let matchesInRound = bracketSize / 4;
  for (let round = 2; round <= winnersRounds; round++) {
    for (let i = 0; i < matchesInRound; i++) {
      matches.push({
        round,
        match_number: matchNumber++,
        player1_id: null,
        player2_id: null,
      });
    }
    matchesInRound = Math.max(1, matchesInRound / 2);
  }

  // Losers bracket: uses negative round numbers to distinguish
  // Losers bracket has (winnersRounds - 1) * 2 rounds
  const losersRounds = (winnersRounds - 1) * 2;
  let losersMatchCount = bracketSize / 4;

  for (let lr = 1; lr <= losersRounds; lr++) {
    // Odd losers rounds keep same count, even rounds halve
    if (lr > 1 && lr % 2 === 0) {
      losersMatchCount = Math.max(1, losersMatchCount / 2);
    }

    for (let i = 0; i < losersMatchCount; i++) {
      matches.push({
        round: -(lr),
        match_number: matchNumber++,
        player1_id: null,
        player2_id: null,
      });
    }
  }

  // Grand finals (round 999) and potential reset (round 1000)
  matches.push({
    round: 999,
    match_number: matchNumber++,
    player1_id: null,
    player2_id: null,
  });

  matches.push({
    round: 1000,
    match_number: matchNumber++,
    player1_id: null,
    player2_id: null,
  });

  return matches;
}

/**
 * Given a completed match, determine which match the winner should advance to
 * in a single elimination bracket.
 */
export function getNextMatchNumber(currentMatchNumber: number, totalFirstRoundMatches: number): number | null {
  // In single elimination: match N feeds into match (totalFirstRound + ceil(N/2))
  const offset = Math.ceil(currentMatchNumber / 2);
  const nextMatch = totalFirstRoundMatches + offset;
  
  // Check if this is beyond the final
  const bracketSize = totalFirstRoundMatches * 2;
  const totalMatches = bracketSize - 1;
  
  if (nextMatch > totalMatches) return null;
  return nextMatch;
}

/**
 * Determine if the winner goes to player1 or player2 slot in the next match.
 */
export function getNextMatchSlot(currentMatchNumber: number): 'player1' | 'player2' {
  return currentMatchNumber % 2 === 1 ? 'player1' : 'player2';
}

/**
 * Generate standard seeding order for balanced brackets.
 * e.g., for 8 players: [0, 7, 3, 4, 1, 6, 2, 5]
 */
function generateSeedOrder(size: number): number[] {
  if (size === 1) return [0];
  if (size === 2) return [0, 1];

  const half = generateSeedOrder(size / 2);
  const result: number[] = [];

  for (const seed of half) {
    result.push(seed);
    result.push(size - 1 - seed);
  }

  return result;
}
