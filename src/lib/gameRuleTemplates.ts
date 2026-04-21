export const SUPPORTED_GAMES = [
  'EA SPORTS FC™ 25',
  'EA SPORTS FC™ 26',
  'Tekken 8',
  'Valorant 1v1',
] as const;

export type SupportedGame = (typeof SUPPORTED_GAMES)[number];

export type TournamentPlatform = 'PC' | 'PlayStation' | 'Xbox' | 'Crossplatform';

export const GAME_PLATFORM_OPTIONS: Record<SupportedGame, TournamentPlatform[]> = {
  'EA SPORTS FC™ 25': ['PlayStation'],
  'EA SPORTS FC™ 26': ['PlayStation'],
  'Tekken 8': ['PlayStation'],
  'Valorant 1v1': ['PC', 'PlayStation', 'Xbox', 'Crossplatform'],
};

export const GAME_DEFAULT_PLATFORM: Record<SupportedGame, TournamentPlatform> = {
  'EA SPORTS FC™ 25': 'PlayStation',
  'EA SPORTS FC™ 26': 'PlayStation',
  'Tekken 8': 'PlayStation',
  'Valorant 1v1': 'PC',
};

// Back-compat: existing imports use GAME_PLATFORMS[game] as a single string
export const GAME_PLATFORMS: Record<SupportedGame, string> = GAME_DEFAULT_PLATFORM;

export const GAME_DEFAULT_DURATION: Record<SupportedGame, number> = {
  'EA SPORTS FC™ 25': 40,
  'EA SPORTS FC™ 26': 40,
  'Tekken 8': 30,
  'Valorant 1v1': 30,
};

export const DEFAULT_PLATFORM_RULES = `1. Respect & Fair Play
- Treat all players, staff, and community members respectfully.
- Harassment, hate speech, threats, or abusive behavior are not allowed.

2. Account & Participation
- Players are responsible for the accuracy of their account and in-game information.
- Joining a competition means agreeing to the published tournament format, timings, and admin decisions.

3. Match Conduct
- Be ready on time and follow check-in, lobby, and reporting instructions.
- Use only allowed settings, platforms, and game modes for each event.
- Cheating, exploiting bugs, match fixing, or using unauthorized tools leads to disqualification.

4. Results & Evidence
- Players must submit truthful results and any requested proof within the required time window.
- Edited, misleading, or fraudulent proof may result in account action or removal from events.

5. Enforcement
- BrightVerse admins may issue warnings, reverse results, remove players, or suspend accounts when rules are broken.
- Platform rules apply across all BrightVerse activities unless a tournament page states extra game-specific rules.`;

const FC_RULES_TEMPLATE = (version: string) => `1. Match Format
- Mode: Online Friendlies
- Half Length: 6 minutes
- Draws: Extra time + penalties
- No custom tactics restrictions

2. Match Rules
- Both players must ready up within 5 minutes of match notification
- Disconnections: If before the 30th minute, rematch. After 30th minute, leading player wins
- Lag/connection issues must be reported immediately with video proof

3. Proof & Reporting
- Screenshot of the final score screen is MANDATORY after every match
- Upload proof via the match page within the result submission deadline
- Failure to submit proof may result in a loss

4. Fair Play
- No exploiting glitches or bugs
- No offensive team names or player names
- Unsportsmanlike conduct will result in disqualification`;

export const DEFAULT_GAME_RULES: Record<SupportedGame, string> = {
  'EA SPORTS FC™ 25': FC_RULES_TEMPLATE('25'),
  'EA SPORTS FC™ 26': FC_RULES_TEMPLATE('26'),
  'Tekken 8': `1. Match Format
- Mode: Private Room (Ranked Rules)
- Rounds per match: Best of 3
- Stage Select: Random
- Character Select: Any character allowed

2. Match Rules
- Both players must join the room within 5 minutes of match notification
- No pausing during rounds without opponent consent
- Disconnections: If before Round 2, rematch. Otherwise, leading player wins

3. Proof & Reporting
- Screenshot of the victory screen is MANDATORY after every match
- Upload proof via the match page within the result submission deadline
- Failure to submit proof may result in a loss

4. Fair Play
- No use of macros, turbo buttons, or third-party tools
- No rage-quitting — disconnecting intentionally counts as a forfeit
- Unsportsmanlike conduct will result in disqualification`,
  'Valorant 1v1': `1. Match Format
- Mode: Custom Game
- Map: To be announced per round (or admin-selected)
- First to 13 rounds wins (or admin-set round limit)
- Overtime: Standard Valorant overtime rules apply

2. Match Rules
- Agents: Any agent allowed (unless restricted by admin)
- Both players must join the custom lobby within 5 minutes of match notification
- No use of abilities that require a teammate

3. Proof & Reporting
- Screenshot of the final scoreboard is MANDATORY after every match
- Upload proof via the match page within the result submission deadline
- Failure to submit proof may result in a loss

4. Fair Play
- No cheating software, exploits, or bug abuse
- No stream sniping if matches are broadcasted
- Unsportsmanlike conduct will result in disqualification`,
};
