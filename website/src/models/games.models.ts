import {TeamId, TeamRankings, TeamRecords, TeamStats} from './teams.models';

export interface GameScore {
  readonly home: number;
  readonly away: number;
}

export interface GameLinescore {
  readonly home: number[];
  readonly away: number[];
}

export enum GameResult {
  Win = 'W',
  Loss = 'L',
  Tie = 'T',
}

export interface GameStats {
  readonly away: Partial<TeamStats>;
  readonly home: Partial<TeamStats>;
}

export interface ReportedTeamStat {
  readonly label: string;
  readonly away?: number | string;
  readonly home?: number | string;
  readonly sources: readonly string[];
}

export interface GameWeather {
  readonly icon: WeatherIcon;
  readonly temperature: number;
}

// TODO: Make this a proper enum based on https://openweathermap.org/weather-conditions.
export type WeatherIcon = string;

interface GameRecords {
  readonly home: TeamRecords;
  readonly away: TeamRecords;
}

interface GameRankings {
  // Either team may be unranked.
  readonly home?: TeamRankings;
  readonly away?: TeamRankings;
}

// TODO: Introduce a `LocationId` enum.
export interface GameLocation {
  readonly city: string;
  readonly state?: string;
  readonly country?: string;
  readonly stadium?: string;
  readonly coordinates: number[];
}

export interface GameInfo {
  /** Notre Dame's result in the game. */
  // TODO: Consider making this required and introducing a `None` type, or using `null`.
  readonly result?: GameResult;

  /** The team Notre Dame played. */
  readonly opponentId: TeamId;

  /** The ID used by ESPN for this game. */
  readonly espnGameId?: number;

  // TODO: Combine `isHomeGame` and `isNeutralSiteGame` into a single `HomeAwayStatus` enum.
  /** True if this was a home game for Notre Dame. */
  readonly isHomeGame: boolean;
  /** True if the game was played on a neutral field rather than either team's home field. */
  readonly isNeutralSiteGame?: boolean;
  /** True if the game is a playoff / bowl game. */
  readonly isBowlGame?: boolean;
  /** True if this was a game in the Shamrock Series. */
  readonly isShamrockSeries?: boolean;
  /** True if ESPN College GameDay was at this game. */
  readonly isCollegeGameDay?: boolean;
  /** True if the game was canceled. */
  readonly isCanceled?: boolean;
  /** True if the game was postponed. */
  readonly isPostponed?: boolean;

  // Handle dates which are in the past or future and which may not have a time nor date.
  readonly date: string | 'TBD';

  /** Which networks broadcasted the game. */
  readonly coverage?: TVNetwork[];

  /** The YouTube video ID for the game highlights. */
  readonly highlightsYouTubeVideoId?: string;

  /** An explicit venue overrides the usual home stadium for that season. */
  readonly location?: GameLocation | 'TBD';

  readonly numOvertimes?: number;

  readonly score?: GameScore;
  readonly linescore?: GameLinescore;
  /** Public URLs or bibliographic citations for individual schedule fields. */
  readonly sources?: {
    readonly date?: readonly string[];
    readonly headCoach?: readonly string[];
    readonly stats?: Partial<Record<keyof TeamStats, readonly string[]>>;
    readonly location?: readonly string[];
    readonly score?: readonly string[];
    readonly linescore?: readonly string[];
    readonly weather?: {readonly temperature?: readonly string[]};
  };
  readonly stats?: GameStats;
  readonly reportedStats?: readonly ReportedTeamStat[];
  readonly weather?: GameWeather;
  readonly records?: GameRecords;
  readonly rankings?: GameRankings;

  // TODO: Introduce a `HeadCoach` enum.
  readonly headCoach?: string;

  /** A nickname for the game, if one exists (e.g. "CFP Final"). */
  readonly nickname?: string;
}

export interface FutureGameInfo {
  readonly date: Date | 'TBD';
  readonly isHomeGame: boolean;
  readonly opponentName: string;
  readonly location?: string;
}

export enum TVNetwork {
  ABC = 'ABC',
  ACCN = 'ACCN',
  CBS = 'CBS',
  CBSSN = 'CBSSN',
  CSTV = 'CSTV',
  ESPN = 'ESPN',
  ESPN2 = 'ESPN2',
  FOX = 'FOX',
  HBOMax = 'HBO Max',
  KATZ = 'KATZ',
  NBC = 'NBC',
  NBCSN = 'NBCSN',
  Pac12Network = 'PACN',
  Peacock = 'PEACOCK',
  RAYCOM = 'RAYCOM',
  TBS = 'TBS',
  TNT = 'TNT',
  TruTV = 'truTV',
  USA = 'USA',
  SportsChannel = 'SPORTSCHANNEL',
  WGN_TV = 'WGN-TV',
  // TODO: Consider removing this type and using `null` instead.
  Unknown = 'UNKNOWN',
}
