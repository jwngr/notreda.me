import {GameInfo, GameResult} from '../../website/src/models/games.models';
import {CURRENT_SEASON, ND_HEAD_COACH} from '../lib/constants';
import {getDateFromGame} from '../lib/datetime';
import {
  fetchNotreDameScheduleForSeason,
  fetchStatsForGame,
  fetchTeamRecordUpThroughNotreDameGameForSeason,
} from '../lib/espn';
import {Logger} from '../lib/logger';
import {NDSchedules} from '../lib/ndSchedules';
import {Polls} from '../lib/polls';
import {Teams} from '../lib/teams';

const logger = new Logger({isSentryEnabled: true});

function isPendingBowl(game: GameInfo): boolean {
  return !!game.isBowlGame && !game.result && !Teams.getById(game.opponentId)?.espnId;
}

async function fetchRecentStats(game: GameInfo, espnGameId: number) {
  const gameDate = getDateFromGame(game.date);
  if (gameDate === 'TBD') return;

  // ESPN may correct a box score for up to a month after kickoff.
  const daysSinceKickoff = (Date.now() - gameDate.getTime()) / 86_400_000;
  if (daysSinceKickoff >= -1 && daysSinceKickoff < 30) {
    return fetchStatsForGame(espnGameId);
  }
}

export async function updateGames(schedule: readonly GameInfo[]) {
  // A playoff berth can be announced before the opponent is known. Only a trailing
  // placeholder can be skipped without shifting the rest of the ESPN schedule.
  const firstPending = schedule.findIndex(isPendingBowl);
  const games = firstPending === -1 ? schedule : schedule.slice(0, firstPending);
  const pendingGames = schedule.slice(games.length);
  if (!pendingGames.every(isPendingBowl)) {
    throw new Error('An unresolved bowl game must follow all confirmed games.');
  }

  const espnGames = await fetchNotreDameScheduleForSeason(
    CURRENT_SEASON,
    games.some((game) => game.isBowlGame)
  );
  if (espnGames.length > schedule.length) {
    throw new Error(`Manually add new game(s) for ${CURRENT_SEASON} season`);
  }
  if (espnGames.length < games.length) {
    throw new Error(`ESPN is missing games from the ${CURRENT_SEASON} schedule.`);
  }

  const confirmedGames = await Promise.all(
    games.map(async (game, i) => {
      const {espnGameId, records} = espnGames[i];
      if (game.espnGameId !== undefined && game.espnGameId !== espnGameId) {
        throw new Error(`Unexpected ESPN game ID ${espnGameId} for ${game.opponentId}.`);
      }

      const [stats, opponentRecords] = await Promise.all([
        fetchRecentStats(game, espnGameId),
        fetchTeamRecordUpThroughNotreDameGameForSeason(
          CURRENT_SEASON,
          game.opponentId,
          espnGameId,
          game.isBowlGame
        ),
      ]);
      const updated = {...game, espnGameId, ...stats};
      if (stats) {
        if (!game.result) {
          logger.warning(
            `Add highlights video for ${CURRENT_SEASON} game versus ${game.opponentId}`
          );
        }
        const homeTeamWon = stats.score.home > stats.score.away;
        updated.result = game.isHomeGame === homeTeamWon ? GameResult.Win : GameResult.Loss;
      }

      // A manually entered result may predate the stats refresh window.
      if (updated.result && !updated.headCoach?.trim()) updated.headCoach = ND_HEAD_COACH;
      updated.records = game.isHomeGame
        ? {home: records, away: opponentRecords}
        : {home: opponentRecords, away: records};
      return updated;
    })
  );
  return {confirmedGames, pendingGames};
}

async function updateNdSchedule() {
  const schedule = await NDSchedules.getForCurrentSeason();
  const {confirmedGames, pendingGames} = await updateGames(schedule);
  if (pendingGames.length) {
    logger.warning('Leaving unresolved bowl games unchanged until their opponents are known.');
  }

  const polls = await Polls.scrapeForSeason(CURRENT_SEASON);
  await Polls.updateForCurrentSeason(polls, confirmedGames);
  await NDSchedules.updateForCurrentSeason([...confirmedGames, ...pendingGames]);
}

if (import.meta.main) {
  try {
    logger.info(`Updating data for ${CURRENT_SEASON} season...`);
    await updateNdSchedule();
    logger.info(`Successfully updated ND schedule for ${CURRENT_SEASON}!`);
  } catch (error) {
    logger.error('Error updating ND schedule.', {error, season: CURRENT_SEASON});
    process.exitCode = 1;
  }
}
