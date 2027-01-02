import {getContrast} from 'polished';

import theme from '../resources/theme.json';
import {DEFAULT_TEAM_COLOR} from './constants';

// The darker striped stats rows sit over a textured background, so use a
// conservative approximation of their background when checking contrast.
const STATS_BACKGROUND = '#bdb28f';
const MIN_CONTRAST = 4.5;

export const getTeamTextColor = (teamColor: string | undefined): string => {
  const color = teamColor || DEFAULT_TEAM_COLOR;
  return getContrast(color, STATS_BACKGROUND) < MIN_CONTRAST ? theme.colors.black : color;
};
