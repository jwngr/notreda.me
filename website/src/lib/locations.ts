import {GameInfo, GameLocation} from '../models/games.models';
import {getDateFromGame} from './datetime';

const NOTRE_DAME_STADIUM_LOCATION: GameLocation = {
  city: 'Notre Dame',
  state: 'IN',
  stadium: 'Notre Dame Stadium',
  coordinates: [41.698399, -86.233917],
};

const CARTIER_FIELD_LOCATION: GameLocation = {
  city: 'Notre Dame',
  state: 'IN',
  stadium: 'Cartier Field',
  coordinates: [41.701239, -86.234417],
};

/**
 * Returns the default venue for home games without a location in the schedule.
 *
 * Historical context:
 * - Cartier Field: 1887 - 1929
 * - Notre Dame Stadium: 1930 - present (current stadium)
 */
export const getHomeGameLocation = (args: {
  readonly season: number;
  readonly date: Date | 'TBD' | undefined;
}): GameLocation => {
  const {season, date} = args;

  // Future home games without a date are assumed to be at Notre Dame Stadium.
  // TODO: `date` should never be `undefined`. Update types to disallow it.
  if (!date || date === 'TBD') {
    return NOTRE_DAME_STADIUM_LOCATION;
  }

  // Cartier Field era: 1887 - 1929.
  if (season < 1930) {
    return CARTIER_FIELD_LOCATION;
  }

  // Notre Dame Stadium era: 1930 - present.
  return NOTRE_DAME_STADIUM_LOCATION;
};

/**
 * Returns the appropriate location for a game. Not every game has an explicit location, so this
 * function normalizes it.
 */
export const getGameLocation = (args: {
  readonly game: GameInfo;
  readonly season: number;
}): GameLocation | 'TBD' | undefined => {
  const {game, season} = args;

  // Some designated home games were played off campus.
  if (game.location) {
    return game.location;
  }

  if (game.isHomeGame && !game.isNeutralSiteGame) {
    const gameDate = getDateFromGame(game.date);
    return getHomeGameLocation({date: gameDate, season});
  }

  return 'TBD';
};

/**
 * Formats a game location as a readable string.
 */
export const formatGameLocationAsString = (args: {
  readonly location: GameLocation | 'TBD' | undefined;
  readonly tbdText: string;
}): string => {
  const {location, tbdText} = args;

  if (!location || location === 'TBD') {
    return tbdText;
  }

  // Format as "City, State" or "City, Country".
  return location.state
    ? `${location.city}, ${location.state}`
    : `${location.city}, ${location.country}`;
};
