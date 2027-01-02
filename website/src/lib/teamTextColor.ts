import {darken, getContrast} from 'polished';

import {DEFAULT_TEAM_COLOR} from './constants';

// The darker striped stats rows sit over a textured background, so use a
// conservative approximation of their background when checking contrast.
const STATS_BACKGROUND = '#bdb28f';
const MIN_CONTRAST = 4.5;

export const getTeamTextColor = (teamColor: string | undefined): string => {
  const color = teamColor || DEFAULT_TEAM_COLOR;
  let adjustedColor = color;
  let amount = 0;

  while (getContrast(adjustedColor, STATS_BACKGROUND) < MIN_CONTRAST && amount < 1) {
    amount = Math.min(amount + 0.05, 1);
    adjustedColor = darken(amount, color);
  }

  return adjustedColor;
};
