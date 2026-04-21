import { Gamepad2, Monitor, type LucideIcon } from 'lucide-react';

import psnSearchFriend from '@/assets/guides/psn-search-friend.png';
import psnAcceptFriend from '@/assets/guides/psn-accept-friend.png';
import psnConfirmFriend from '@/assets/guides/psn-confirm-friend.png';
import tekken8HostMatchVideo from '@/assets/guides/tekken8-host-match.mp4';
import fc25HostMatchVideo from '@/assets/guides/fc25-host-match.mp4';
import fc26HostMatchVideo from '@/assets/guides/fc26-host-match.mp4';
import valorantHostMatchVideo from '@/assets/guides/valorant-host-match.mp4';
import valorantAddFriendLobby from '@/assets/guides/valorant-add-friend-lobby.png';
import valorantAddFriendPopup from '@/assets/guides/valorant-add-friend-popup.png';
import valorantAcceptFriend from '@/assets/guides/valorant-accept-friend.png';

export interface GameGuideStep {
  title: string;
  description: string;
  badge?: string;
  image?: string;
  imageAlt: string;
  imagePlaceholderLabel: string;
}

export interface GameGuideSection {
  id: 'addFriend' | 'hostMatch' | 'joinMatch';
  title: string;
  description: string;
  badge?: string;
  ruleReminder?: string;
  roomSettings?: { label: string; value: string }[];
  videoSrc?: string;
  youtubeUrl?: string;
  startTime?: number;
  endTime?: number;
  steps: GameGuideStep[];
}

export interface GameGuide {
  platform: string;
  icon: LucideIcon;
  intro: string;
  ruleHighlights?: string[];
  notes?: string[];
  sections: GameGuideSection[];
}

const HJ_RULE = 'Player 1 is the Host (H) — they create the room. Player 2 is the Joiner (J) — they accept the invite. Check the bracket or match card for your role.';

const fc25Guide: GameGuide = {
  platform: 'PlayStation',
  icon: Gamepad2,
  intro:
    'Use your PlayStation friends list and FC 25 Online Friendlies flow. Always match the tournament rules before kickoff.',
  ruleHighlights: [
    HJ_RULE,
    'Host must apply the tournament match rules before inviting the opponent.',
    'Both players should confirm they are in the correct lobby before starting.',
  ],
  notes: [
    'Menu labels can vary slightly by mode update, but Online Friendlies remains the correct path.',
  ],
  sections: [
    {
      id: 'addFriend',
      title: 'Add your opponent first',
      description: 'Exchange PSN IDs and become PlayStation friends before trying to create the match.',
      badge: 'Required first',
      steps: [
        {
          title: 'Open the PlayStation friends search',
          description:
            'From the PlayStation home screen, open Game Base or Friends, then search for your opponent\u2019s PSN ID exactly as they provided it.',
          image: psnSearchFriend,
          imageAlt: 'PlayStation friend search screen.',
          imagePlaceholderLabel: 'Add friend screenshot placeholder',
        },
        {
          title: 'Send the friend request',
          description:
            'Open the opponent profile and send a friend request. Ask them to accept before either player enters FC 25.',
          image: psnAcceptFriend,
          imageAlt: 'PlayStation friend request screen.',
          imagePlaceholderLabel: 'Friend request action placeholder',
        },
        {
          title: 'Confirm the friend is visible in FC 25',
          description:
            'Once accepted, open FC 25 and confirm the opponent appears in your online friends list so invitations work smoothly.',
          image: psnConfirmFriend,
          imageAlt: 'Friend confirmed visible in FC 25.',
          imagePlaceholderLabel: 'Friend accepted placeholder',
        },
      ],
    },
    {
      id: 'hostMatch',
      title: 'Host and invite if you are assigned as host',
      description: 'Watch the video below to learn how to create and host the match.',
      badge: 'Host only',
      roomSettings: [
        { label: 'Game Mode', value: 'Online Friendly' },
        { label: 'Match Type', value: '1 vs 1' },
        { label: 'Match Format', value: 'Single Match (Best of 1)' },
        { label: 'Half Length', value: '6 Minutes' },
        { label: 'Game Speed', value: 'Normal' },
        { label: 'Difficulty', value: 'Legendary' },
        { label: 'Weather', value: 'Clear' },
        { label: 'Injuries', value: 'On' },
        { label: 'Offside', value: 'On' },
        { label: 'Handball', value: 'Off' },
      ],
      videoSrc: fc25HostMatchVideo,
      startTime: 7,
      steps: [],
    },
    {
      id: 'joinMatch',
      title: 'Join if you are the invited player',
      description: "Once you're friends, you'll receive a game invite notification on your console. Simply accept it to join the match.",
      badge: 'Invited player',
      steps: [],
    },
  ],
};

const tekken8Guide: GameGuide = {
  platform: 'PlayStation',
  icon: Gamepad2,
  intro:
    'Tekken 8 private matches work best when both players are PlayStation friends first and the host creates the correct player room settings.',
  ruleHighlights: [
    HJ_RULE,
    'The room host must apply the tournament rules before the opponent joins.',
    'Do not start until both players confirm stage, round, and timer settings match the event rules.',
  ],
  notes: [
    'Depending on the current build, private room labels can vary slightly, but the flow is still Online \u2192 Player Match / Room Match.',
  ],
  sections: [
    {
      id: 'addFriend',
      title: 'Add your opponent as a PlayStation friend',
      description: 'This makes it easier to identify the correct player and coordinate the private room.',
      badge: 'Required first',
      steps: [
        {
          title: 'Search their PSN ID on PlayStation',
          description:
            'Open your PlayStation friends search and look up the exact PSN ID your opponent provided during the tournament process.',
          image: psnSearchFriend,
          imageAlt: 'PlayStation friend search screen.',
          imagePlaceholderLabel: 'PSN search placeholder',
        },
        {
          title: 'Send and accept the friend request',
          description:
            'Send the friend request and wait for the opponent to accept before either player tries to create or join the room.',
          image: psnAcceptFriend,
          imageAlt: 'PlayStation friend request screen.',
          imagePlaceholderLabel: 'Friend acceptance placeholder',
        },
        {
          title: 'Confirm you can identify each other',
          description:
            'Message briefly if needed so both players know which ID to look for once the room or invite is live.',
          image: psnConfirmFriend,
          imageAlt: 'Friend confirmed on PlayStation.',
          imagePlaceholderLabel: 'Friend confirmed placeholder',
        },
      ],
    },
    {
      id: 'hostMatch',
      title: 'Create the room if you are host',
      description: 'Watch the video below to learn how to create and host the room.',
      badge: 'Host only',
      roomSettings: [
        { label: 'Game Mode', value: 'Player Match' },
        { label: 'Match Type', value: '1 vs 1' },
        { label: 'Rounds to Win', value: '3' },
        { label: 'Round Timer', value: '60 seconds' },
        { label: 'Match Format', value: 'Best of 3 Games' },
        { label: 'Finals Format', value: 'Best of 5 Games (optional)' },
        { label: 'Stage Select', value: 'Random' },
        { label: 'Stage Hazard', value: 'Default' },
      ],
      videoSrc: tekken8HostMatchVideo,
      startTime: 16,
      steps: [],
    },
    {
      id: 'joinMatch',
      title: 'Join the room if you are invited',
      description: "Once you're friends, you'll receive a game invite notification on your console. Simply accept it to join the match.",
      badge: 'Invited player',
      steps: [],
    },
  ],
};

const valorantPCGuide: GameGuide = {
  platform: 'PC',
  icon: Monitor,
  intro:
    'For Valorant 1v1 on PC, add your opponent via their Riot ID in the game lobby, then create a custom game with the exact tournament settings.',
  ruleHighlights: [
    HJ_RULE,
    'The host must configure the custom lobby exactly as the tournament rules require before launching.',
    'Both players should confirm the map and mode before the match starts.',
  ],
  notes: [
    'Custom game layout can vary slightly by patch, but the core flow stays the same: Add Friend → Custom Game.',
  ],
  sections: [
    {
      id: 'addFriend',
      title: 'Add your opponent via Riot ID',
      description:
        'Add your opponent as a friend in Valorant using their Riot ID before starting the match.',
      badge: 'Required first',
      steps: [
        {
          title: 'Find the Add Friend icon',
          description:
            'In the Valorant main menu, look at the bottom-right corner of the screen for a small person icon with a plus sign. Click it to open the Add Friend panel.',
          image: valorantAddFriendLobby,
          imageAlt: 'Valorant lobby showing the Add Friend icon in the bottom-right corner.',
          imagePlaceholderLabel: 'Add friend icon location',
        },
        {
          title: "Enter your opponent's Riot ID and Tagline",
          description:
            "A pop-up will appear asking for a Riot ID and Tagline. Enter your opponent's name followed by the # and their tagline (e.g. Player#1234). Players can change their Tagline freely, so always confirm the exact one with your opponent before adding.",
          image: valorantAddFriendPopup,
          imageAlt: 'Valorant Add Friend pop-up showing Riot ID and Tagline fields.',
          imagePlaceholderLabel: 'Riot ID entry popup',
        },
        {
          title: 'Accept and party up',
          description:
            "Once the friend request is sent, your opponent will be prompted to accept or decline. After accepting, they'll appear in your friends list under the Social tab. Invite them to your party (or join theirs) — once you're both on the home screen together, you're ready to go.",
          image: valorantAcceptFriend,
          imageAlt: 'Valorant accept friend request screen',
          imagePlaceholderLabel: 'Accept friend request',
        },
      ],
    },
    {
      id: 'hostMatch',
      title: 'Create the custom game if you are host',
      description: 'Watch the video below to learn how to create and host the custom game.',
      badge: 'Host only',
      roomSettings: [
        { label: 'Game Mode', value: 'Custom Game' },
        { label: 'Match Type', value: '1 vs 1' },
        { label: 'Match Format', value: 'First to 7 Rounds (FT7)' },
        { label: 'Map Pool', value: 'Ascent, Bind, Haven, Split' },
        { label: 'Map Selection (Game 1)', value: 'Random or Tournament Default' },
        { label: 'Map Selection (Later)', value: 'Random or Admin Selected' },
        { label: 'Game Mode (Lobby)', value: 'Standard' },
        { label: 'Cheats', value: 'Off' },
        { label: 'Overtime', value: 'Off' },
        { label: 'Tournament Mode', value: 'On (if available)' },
        { label: 'Spectators', value: 'Disabled' },
      ],
      videoSrc: valorantHostMatchVideo,
      startTime: 10,
      steps: [],
    },
    {
      id: 'joinMatch',
      title: 'Join the custom lobby if you are invited',
      description: "Once you're friends, you'll receive a game invite notification in the Valorant client. Simply accept it to join the match.",
      badge: 'Invited player',
      steps: [],
    },
  ],
};

const VALORANT_ROOM_SETTINGS = [
  { label: 'Game Mode', value: 'Custom Game' },
  { label: 'Match Type', value: '1 vs 1' },
  { label: 'Match Format', value: 'First to 7 Rounds (FT7)' },
  { label: 'Map Pool', value: 'Ascent, Bind, Haven, Split' },
  { label: 'Map Selection (Game 1)', value: 'Random or Tournament Default' },
  { label: 'Cheats', value: 'Off' },
  { label: 'Overtime', value: 'Off' },
  { label: 'Tournament Mode', value: 'On (if available)' },
  { label: 'Spectators', value: 'Disabled' },
];

const valorantPSGuide: GameGuide = {
  platform: 'PlayStation',
  icon: Gamepad2,
  intro:
    'For Valorant 1v1 on PlayStation 5, add your opponent as a PSN friend first, then launch Valorant and host a custom game from the in-game lobby.',
  ruleHighlights: [
    HJ_RULE,
    'The host must configure the custom lobby exactly as the tournament rules require before launching.',
    'Both players should confirm the map and mode before the match starts.',
  ],
  notes: [
    'Valorant on PS5 uses the same custom game flow as PC — only the friend invite happens through PSN.',
  ],
  sections: [
    {
      id: 'addFriend',
      title: 'Add your opponent as a PlayStation friend',
      description: 'Exchange PSN IDs and become PlayStation friends before launching Valorant.',
      badge: 'Required first',
      steps: [
        {
          title: 'Search their PSN ID',
          description:
            "From the PS5 home screen, open Game Base or Friends, then search for your opponent's PSN ID exactly as they provided it.",
          image: psnSearchFriend,
          imageAlt: 'PlayStation friend search screen.',
          imagePlaceholderLabel: 'PSN search placeholder',
        },
        {
          title: 'Send and accept the friend request',
          description:
            'Send the friend request and wait for the opponent to accept before either player launches Valorant.',
          image: psnAcceptFriend,
          imageAlt: 'PlayStation friend request screen.',
          imagePlaceholderLabel: 'Friend acceptance placeholder',
        },
        {
          title: 'Confirm the friend is visible in Valorant',
          description:
            'Launch Valorant on PS5 and confirm the opponent appears in your in-game friends list under the Social tab.',
          image: psnConfirmFriend,
          imageAlt: 'Friend confirmed visible in Valorant.',
          imagePlaceholderLabel: 'Friend visible in Valorant',
        },
      ],
    },
    {
      id: 'hostMatch',
      title: 'Create the custom game if you are host',
      description: 'From the Valorant PS5 main menu, open Play → Custom Game and configure the lobby.',
      badge: 'Host only',
      roomSettings: VALORANT_ROOM_SETTINGS,
      steps: [
        {
          title: 'Open the Play menu',
          description: 'In the Valorant main menu on PS5, press the Play button and select Custom Game from the mode list.',
          imageAlt: 'PS5 Valorant play menu.',
          imagePlaceholderLabel: 'PS5 play menu screenshot',
        },
        {
          title: 'Configure the room',
          description: 'Apply the room settings exactly as listed above. Set the lobby to private so only your invited opponent can join.',
          imageAlt: 'Valorant custom game settings on PS5.',
          imagePlaceholderLabel: 'Custom game settings',
        },
        {
          title: 'Invite your opponent',
          description: 'Open the Social tab, find your opponent in your friends list, and send them an invite to your custom lobby.',
          imageAlt: 'Invite friend to Valorant lobby on PS5.',
          imagePlaceholderLabel: 'Invite friend screenshot',
        },
      ],
    },
    {
      id: 'joinMatch',
      title: 'Join the custom lobby if you are invited',
      description: "Once you're PSN friends, you'll receive a game invite notification in Valorant. Accept it to join the match.",
      badge: 'Invited player',
      steps: [],
    },
  ],
};

const valorantXboxGuide: GameGuide = {
  platform: 'Xbox',
  icon: Gamepad2,
  intro:
    'For Valorant 1v1 on Xbox, add your opponent via their Xbox gamertag first, then launch Valorant and host a custom game from the in-game lobby.',
  ruleHighlights: [
    HJ_RULE,
    'The host must configure the custom lobby exactly as the tournament rules require before launching.',
    'Both players should confirm the map and mode before the match starts.',
  ],
  notes: [
    'Valorant on Xbox uses the same custom game flow as PC — only the friend invite happens through your Xbox gamertag.',
  ],
  sections: [
    {
      id: 'addFriend',
      title: 'Add your opponent via Xbox gamertag',
      description: 'Exchange Xbox gamertags and add each other as friends before launching Valorant.',
      badge: 'Required first',
      steps: [
        {
          title: 'Open the Xbox friends search',
          description:
            "From the Xbox home screen, press the Xbox button, open the People tab, then search for your opponent's gamertag exactly as they provided it.",
          imageAlt: 'Xbox friend search screen.',
          imagePlaceholderLabel: 'Xbox friends search',
        },
        {
          title: 'Send and accept the friend request',
          description:
            'Send the friend request and wait for the opponent to accept before either player launches Valorant.',
          imageAlt: 'Xbox friend request screen.',
          imagePlaceholderLabel: 'Friend request screenshot',
        },
        {
          title: 'Confirm the friend is visible in Valorant',
          description:
            'Launch Valorant on Xbox and confirm the opponent appears in your in-game friends list under the Social tab.',
          imageAlt: 'Friend visible in Valorant on Xbox.',
          imagePlaceholderLabel: 'Friend visible in Valorant',
        },
      ],
    },
    {
      id: 'hostMatch',
      title: 'Create the custom game if you are host',
      description: 'From the Valorant Xbox main menu, open Play → Custom Game and configure the lobby.',
      badge: 'Host only',
      roomSettings: VALORANT_ROOM_SETTINGS,
      steps: [
        {
          title: 'Open the Play menu',
          description: 'In the Valorant main menu on Xbox, press the Play button and select Custom Game from the mode list.',
          imageAlt: 'Xbox Valorant play menu.',
          imagePlaceholderLabel: 'Xbox play menu screenshot',
        },
        {
          title: 'Configure the room',
          description: 'Apply the room settings exactly as listed above. Set the lobby to private so only your invited opponent can join.',
          imageAlt: 'Valorant custom game settings on Xbox.',
          imagePlaceholderLabel: 'Custom game settings',
        },
        {
          title: 'Invite your opponent',
          description: 'Open the Social tab, find your opponent in your friends list, and send them an invite to your custom lobby.',
          imageAlt: 'Invite friend to Valorant lobby on Xbox.',
          imagePlaceholderLabel: 'Invite friend screenshot',
        },
      ],
    },
    {
      id: 'joinMatch',
      title: 'Join the custom lobby if you are invited',
      description: "Once you're Xbox friends, you'll receive a game invite notification in Valorant. Accept it to join the match.",
      badge: 'Invited player',
      steps: [],
    },
  ],
};

// Back-compat alias used in the GAME_GUIDES record below
const valorantGuide = valorantPCGuide;

export const VALORANT_GUIDES_BY_PLATFORM: Record<'PC' | 'PlayStation' | 'Xbox', GameGuide> = {
  PC: valorantPCGuide,
  PlayStation: valorantPSGuide,
  Xbox: valorantXboxGuide,
};

const fc26Guide: GameGuide = {
  platform: 'PlayStation',
  icon: Gamepad2,
  intro:
    'Use your PlayStation friends list and FC 26 Online Friendlies flow. Always match the tournament rules before kickoff.',
  ruleHighlights: [
    HJ_RULE,
    'Host must apply the tournament match rules before inviting the opponent.',
    'Both players should confirm they are in the correct lobby before starting.',
  ],
  notes: [
    'Menu labels can vary slightly by mode update, but Online Friendlies remains the correct path.',
  ],
  sections: [
    {
      id: 'addFriend',
      title: 'Add your opponent first',
      description: 'Exchange PSN IDs and become PlayStation friends before trying to create the match.',
      badge: 'Required first',
      steps: [
        {
          title: 'Open the PlayStation friends search',
          description:
            'From the PlayStation home screen, open Game Base or Friends, then search for your opponent\u2019s PSN ID exactly as they provided it.',
          image: psnSearchFriend,
          imageAlt: 'PlayStation friend search screen.',
          imagePlaceholderLabel: 'Add friend screenshot placeholder',
        },
        {
          title: 'Send the friend request',
          description:
            'Open the opponent profile and send a friend request. Ask them to accept before either player enters FC 26.',
          image: psnAcceptFriend,
          imageAlt: 'PlayStation friend request screen.',
          imagePlaceholderLabel: 'Friend request action placeholder',
        },
        {
          title: 'Confirm the friend is visible in FC 26',
          description:
            'Once accepted, open FC 26 and confirm the opponent appears in your online friends list so invitations work smoothly.',
          image: psnConfirmFriend,
          imageAlt: 'Friend confirmed visible in FC 26.',
          imagePlaceholderLabel: 'Friend accepted placeholder',
        },
      ],
    },
    {
      id: 'hostMatch',
      title: 'Host and invite if you are assigned as host',
      description: 'Watch the video below to learn how to create and host the match.',
      badge: 'Host only',
      roomSettings: [
        { label: 'Game Mode', value: 'Online Friendly' },
        { label: 'Match Type', value: '1 vs 1' },
        { label: 'Match Format', value: 'Single Match (Best of 1)' },
        { label: 'Half Length', value: '6 Minutes' },
        { label: 'Game Speed', value: 'Normal' },
        { label: 'Difficulty', value: 'Legendary' },
        { label: 'Weather', value: 'Clear' },
        { label: 'Injuries', value: 'On' },
        { label: 'Offside', value: 'On' },
        { label: 'Handball', value: 'Off' },
      ],
      videoSrc: fc26HostMatchVideo,
      startTime: 11,
      steps: [],
    },
    {
      id: 'joinMatch',
      title: 'Join if you are the invited player',
      description: "Once you're friends, you'll receive a game invite notification on your console. Simply accept it to join the match.",
      badge: 'Invited player',
      steps: [],
    },
  ],
};

const GAME_GUIDES: Record<string, GameGuide> = {
  'EA SPORTS FC\u2122 25': fc25Guide,
  'EA SPORTS FC 25': fc25Guide,
  'EA SPORTS FC\u2122 26': fc26Guide,
  'EA SPORTS FC 26': fc26Guide,
  'Tekken 8': tekken8Guide,
  'Valorant 1v1': valorantGuide,
  Valorant: valorantGuide,
};

export function getGameGuide(game: string, platform?: string | null): GameGuide | null {
  const lower = game.toLowerCase();
  const isValorant = lower.includes('valorant') || game === 'Valorant 1v1' || game === 'Valorant';

  if (isValorant) {
    const p = platform ?? null;
    if (p === 'PC') return valorantPCGuide;
    if (p === 'PlayStation') return valorantPSGuide;
    if (p === 'Xbox') return valorantXboxGuide;
    if (p === 'Crossplatform') return null; // UI must render picker
    return valorantPCGuide;
  }

  if (GAME_GUIDES[game]) return GAME_GUIDES[game];
  if (lower.includes('fc 26') || lower.includes('fc™ 26')) return fc26Guide;
  if (lower.includes('fc') || lower.includes('football') || lower.includes('soccer')) return fc25Guide;
  if (lower.includes('tekken')) return tekken8Guide;

  return null;
}
