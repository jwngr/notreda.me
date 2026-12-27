import fs from 'fs/promises';
import path from 'path';
import {fileURLToPath} from 'url';

import type {Cheerio, CheerioAPI} from 'cheerio';
import type {Element} from 'domhandler';
import _ from 'lodash';
import prettier from 'prettier';

import {GameInfo} from '../../website/src/models/games.models';
import {
  IndividualTeamPollData,
  PollType,
  SeasonAllPollRankings,
  WeeklyIndividualPollRanking,
} from '../../website/src/models/polls.models';
import {Writable} from '../models/utils.models';
import {CURRENT_SEASON} from './constants';
import {getDateFromGame} from './datetime';
import {Logger} from './logger';
import {Scraper} from './scraper';
import {Teams} from './teams';
import {assertNever} from './utils';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const POLLS_DATA_DIRECTORY = path.resolve(__dirname, '../../data/polls');

const logger = new Logger({isSentryEnabled: false});

function extractTeamName(val: string): string {
  const rawTeamName = val
    .replace(/\s\(\d+.*$/, '')
    .replace(/\*/g, '')
    .trim();

  return Teams.normalizeName(rawTeamName);
}

function extractRecord(input: string): string | null {
  const match = input.match(/\(\d+–\d+\)/);
  return match ? match[0].replace('–', '-').replace(/\(|\)/g, '') : null;
}

function parseWikipediaWeeklyPolls(
  $: CheerioAPI,
  table: Cheerio<Element>,
  season: number
): WeeklyIndividualPollRanking[] {
  const tableRows = table.find('tr');
  const weeklyRankings: WeeklyIndividualPollRanking[] = [];

  // Parse the header row. Ignore the first and last columns, which are just week numbers.
  const weeklyHeaderCells = tableRows.eq(0).find('th').slice(1, -1);
  weeklyHeaderCells.each((weekIndex, cell) => {
    const cellText = $(cell).text().trim();
    if (cellText.startsWith('Preseason')) {
      weeklyRankings[weekIndex] = {date: 'Preseason', teams: {}};
    } else {
      const dateText = cellText
        .replace(/Week \d+/, '')
        .replace(/\[.*\]/, '')
        .replace('(Final)', '')
        .trim();
      if (!dateText) return;
      const isInFollowingYear = dateText.startsWith('Jan') || dateText.startsWith('Feb');
      const date = new Date(`${dateText}, ${isInFollowingYear ? season + 1 : season}`);
      // Ignore cells which don't have dates, such as the first and last columns.
      if (isNaN(date.getTime())) return;
      // Ignore future polls.
      const isInFuture = date.getTime() > Date.now();
      if (isInFuture) return;
      weeklyRankings[weekIndex] = {date: date.toISOString().split('T')[0], teams: {}};
    }
  });

  // Ignore the first header row and the last two rows, which are a repeated header and the dropped
  // team info.
  const weeklyRankingsTableRows = tableRows.slice(1, -2);

  const currentWeeklyRankings: number[] = [];
  const weeklyTieCounters: number[] = [];
  weeklyRankingsTableRows.each((_, row) => {
    $(row)
      .find('td')
      .each((weekIndex, cell) => {
        const cellText = $(cell).text().trim();
        // Keep the original column index even if a header was undated or in the future.
        if (!cellText || !weeklyRankings[weekIndex]) return;

        weeklyTieCounters[weekIndex] = weeklyTieCounters[weekIndex] ?? 0;
        currentWeeklyRankings[weekIndex] = currentWeeklyRankings[weekIndex] ?? 0;

        if (cellText.includes('т')) {
          // Only increment the ranking if this is the first team listed for the tie.
          if (weeklyTieCounters[weekIndex] === 0) {
            currentWeeklyRankings[weekIndex]++;
          }

          // Increment the tie counter.
          weeklyTieCounters[weekIndex]++;
        } else {
          if (weeklyTieCounters[weekIndex] !== 0) {
            // If ties preceded this team, increment the ranking by the number of teams in the tie.
            // The increment for the current team is already included because the first tied team in
            // the tie is double-counted.
            currentWeeklyRankings[weekIndex] += weeklyTieCounters[weekIndex];
            weeklyTieCounters[weekIndex] = 0;
          } else {
            // Increment the ranking.
            currentWeeklyRankings[weekIndex]++;
          }
        }

        const teamName = extractTeamName(cellText);
        const record = extractRecord(cellText) ?? '0-0';

        weeklyRankings[weekIndex].teams[teamName] = {
          record,
          // TODO: Properly handle ties
          ranking: currentWeeklyRankings[weekIndex],
          // This gets set in a loop later since the previous week's rankings are incomplete.
          previousRanking: -1,
          // TODO: Add back support for points. It is not in the Wikipedia data.
        };
      });
  });

  const populatedWeeklyRankings = weeklyRankings.filter(({teams}) => Object.keys(teams).length > 0);

  // Update `previousRanking` for each team for each week now that we have full data.
  populatedWeeklyRankings.forEach((ranking, i) => {
    Object.entries(ranking.teams).forEach(([teamName, team]) => {
      (team as Writable<IndividualTeamPollData>).previousRanking =
        i === 0 ? 'NR' : (populatedWeeklyRankings[i - 1].teams[teamName]?.ranking ?? 'NR');
    });
  });

  return populatedWeeklyRankings;
}

export class Polls {
  /**
   * Returns the poll rankings for a season from the source of truth local file.
   */
  static getForSeason(season: number): SeasonAllPollRankings | null {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require(`${POLLS_DATA_DIRECTORY}/${season}.json`);
  }

  /**
   * Returns the poll rankings for a season by scraping the web.
   */
  static async scrapeForSeason(season: number): Promise<SeasonAllPollRankings> {
    // Fetch the HTML of the ESPN rankings page for each week of the season. Fetch up to a max number
    // of weeks, which should be enough for any season. We cannot rely on using ND's game count
    // because ND bye weeks would not be considered. Some of these fetches return an empty page and
    // will be filtered out later.
    const $scrapedResult = await Scraper.get(
      `https://en.wikipedia.org/wiki/${season}_NCAA_Division_I_FBS_football_rankings`
    );

    const pollRankings: SeasonAllPollRankings = {
      [PollType.AP]: [],
      [PollType.Coaches]: [],
      [PollType.CFBPlayoff]: [],
    };

    const $headings = $scrapedResult('.mw-heading');
    $headings.each((_, heading) => {
      const headingText = $scrapedResult(heading).find('h2').text().trim();

      let pollType: PollType | undefined;
      switch (headingText.toLowerCase()) {
        case 'ap poll':
          pollType = PollType.AP;
          break;
        case 'coaches poll':
          pollType = PollType.Coaches;
          break;
        case 'cfp rankings':
          pollType = PollType.CFBPlayoff;
          break;
        default:
          break;
      }

      if (!pollType) return;

      // Find the table following the heading.
      let maybeTableContainer = $scrapedResult(heading).next();
      // Wikipedia's current rankings pages render poll tables without the
      // `wikitable` class, while older pages used it. Accept either form.
      let maybeTable = maybeTableContainer.find('table');
      let chances = 0;
      while (chances < 2 && maybeTableContainer && maybeTable.length === 0) {
        chances++;
        maybeTableContainer = maybeTableContainer.next();
        maybeTable = maybeTableContainer.find('table');
      }

      if (maybeTable.length === 0) {
        switch (pollType) {
          case PollType.AP:
          case PollType.Coaches:
            logger.error('No rankings table found', {pollType, headingText});
            break;
          case PollType.CFBPlayoff:
            // This is expected for seasons before the CFP was created.
            break;
          default:
            assertNever(pollType);
        }
        return;
      }

      pollRankings[pollType] = parseWikipediaWeeklyPolls($scrapedResult, maybeTable, season);
    });

    return pollRankings;
  }

  static updateForSeason = async ({
    season,
    seasonPollsData,
    seasonScheduleData,
  }: {
    readonly season: number;
    readonly seasonPollsData: SeasonAllPollRankings;
    readonly seasonScheduleData: readonly GameInfo[];
  }): Promise<void> => {
    if (!seasonPollsData.ap.length || !seasonPollsData.coaches.length) {
      throw new Error(`Missing AP or Coaches poll for ${season}.`);
    }

    // Copy the updated poll rankings into the ND season schedule data.
    seasonScheduleData.forEach((game) => {
      const gameDate = getDateFromGame(game.date);
      if (gameDate === 'TBD') {
        throw new Error(`Game date is missing for ${season} ${game.opponentId}`);
      }

      // Clear any existing rankings.
      delete (game as Writable<GameInfo>).rankings;

      for (const [pollId, pollData] of Object.entries(seasonPollsData)) {
        // Loop through the weekly polls in reverse to find the ranking just before the game.
        const rankingBeforeGame = [...pollData].reverse().find((poll) => {
          // Every game is after the preseason rankings.
          if (poll.date === 'Preseason') return true;

          // Otherwise, keep going until we find a poll from before the game..
          return gameDate.getTime() > new Date(poll.date).getTime();
        });

        // Not every poll has a ranking every week.
        if (!rankingBeforeGame) return;

        if ('Notre Dame' in rankingBeforeGame.teams) {
          const homeOrAway = game.isHomeGame ? 'home' : 'away';
          _.set(
            game,
            ['rankings', homeOrAway, pollId],
            rankingBeforeGame.teams['Notre Dame'].ranking
          );
        }

        const opponentTeamName = Teams.getById(game.opponentId).name;
        if (opponentTeamName in rankingBeforeGame.teams) {
          const homeOrAway = game.isHomeGame ? 'away' : 'home';
          _.set(
            game,
            ['rankings', homeOrAway, pollId],
            rankingBeforeGame.teams[opponentTeamName].ranking
          );
        }
      }
    });

    const filePath = path.join(POLLS_DATA_DIRECTORY, `${season}.json`);
    const config = await prettier.resolveConfig(filePath);
    const formattedData = await prettier.format(JSON.stringify(seasonPollsData), {
      ...config,
      parser: 'json',
    });
    await fs.writeFile(filePath, formattedData);
  };

  static updateForCurrentSeason(
    seasonPollsData: SeasonAllPollRankings,
    seasonScheduleData: readonly GameInfo[]
  ): Promise<void> {
    return this.updateForSeason({season: CURRENT_SEASON, seasonPollsData, seasonScheduleData});
  }
}
