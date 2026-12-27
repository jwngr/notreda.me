import {darken} from 'polished';
import React from 'react';
import styled from 'styled-components';

import {DEFAULT_TEAM_COLOR} from '../../lib/constants';
import {Teams} from '../../lib/teams';
import {GameStats, ReportedTeamStat} from '../../models/games.models';
import {TeamId, TeamStats} from '../../models/teams.models';
import {FlexRow} from '../common/Flex';
import {GameStatsRow} from './GameStatsRow';
import {
  STATS_HEADER_COLUMN_STYLES,
  STATS_HEADER_SPACER_STYLES,
  STATS_SECTION_BREAKPOINTS,
} from './GameSummary.styles';

const GameStatsWrapper = styled.div`
  width: 100%;
  margin-top: 32px;
  border: solid 3px ${({theme}) => theme.colors.black};
`;

const GameStatsHeaderRow = styled(FlexRow)`
  margin-top: -17px;
`;

interface GameStatsHeaderProps {
  readonly $longestHeaderTextLength: number;
}

const GameStatsHeader = styled(FlexRow).attrs({justify: 'center'})<GameStatsHeaderProps>`
  p {
    flex: 1;
    min-width: 132px;
    max-width: 200px;
    display: flex;
    padding: 4px 0;
    text-align: center;
    align-items: center;
    justify-content: center;
    -webkit-text-stroke: 1px; /* TODO: cross-browser solution */
    -webkit-text-stroke-color: ${({theme}) => darken(0.2, theme.colors.green)};
    text-shadow: ${({theme}) => theme.colors.black} 1px 1px;
    font-family: 'Bungee';
    font-size: ${({$longestHeaderTextLength}) => ($longestHeaderTextLength > 14 ? '12px' : '14px')};
    color: ${({theme}) => theme.colors.white};
    border: solid 3px ${({theme}) => theme.colors.black};
  }

  @media (min-width: ${STATS_SECTION_BREAKPOINTS[0] + 1}px) {
    ${STATS_HEADER_COLUMN_STYLES.leftLarge}
  }

  @media (max-width: ${STATS_SECTION_BREAKPOINTS[0]}px) {
    ${STATS_HEADER_COLUMN_STYLES.leftSmall}
  }

  @media (max-width: ${STATS_SECTION_BREAKPOINTS[1]}px) {
    ${STATS_HEADER_COLUMN_STYLES.middle}
  }

  @media (max-width: ${STATS_SECTION_BREAKPOINTS[2]}px) {
    ${STATS_HEADER_COLUMN_STYLES.leftLarge}
  }

  @media (max-width: ${STATS_SECTION_BREAKPOINTS[3]}px) {
    ${STATS_HEADER_COLUMN_STYLES.middle}
  }
`;

const GameStatsHeaderSpacer = styled.div`
  ${STATS_HEADER_SPACER_STYLES.left}

  @media (max-width: ${STATS_SECTION_BREAKPOINTS[1]}px) {
    ${STATS_HEADER_SPACER_STYLES.middle}
  }

  @media (max-width: ${STATS_SECTION_BREAKPOINTS[2]}px) {
    ${STATS_HEADER_SPACER_STYLES.left}
  }

  @media (max-width: ${STATS_SECTION_BREAKPOINTS[3]}px) {
    ${STATS_HEADER_SPACER_STYLES.middle}
  }
`;

const ExtraStats = styled.details`
  border-top: solid 3px ({theme}) => theme.colors.black;
  padding: 8px;
  font:
    14px 'Inter',
    sans-serif;

  summary {
    cursor: pointer;
    font-weight: bold;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 8px;
  }

  td,
  th {
    padding: 5px;
    text-align: center;
  }

  th[scope='row'] {
    text-align: left;
    font-weight: normal;
  }
`;

type TeamStatValues = Partial<TeamStats>;
type StatValue = number | string | undefined;

interface StatRow {
  readonly label: string;
  readonly value: (stats: TeamStatValues) => StatValue;
  readonly group?: boolean;
  readonly reverse?: boolean;
}

const sumIfKnown = (first: number | undefined, second: number | undefined) =>
  first === undefined || second === undefined ? undefined : first + second;

const statPair = (first: number | undefined, second: number | undefined, separator: string) =>
  first === undefined && second === undefined
    ? undefined
    : `${first ?? '—'}${separator}${second ?? '—'}`;

const baseRows = (needsPrintedYardage: boolean): readonly StatRow[] => [
  {label: '1st Downs', value: (s) => s.firstDowns, group: true},
  {
    label: '3rd Down Efficiency',
    value: (s) => statPair(s.thirdDownConversions, s.thirdDownAttempts, ' / '),
  },
  {
    label: '4th Down Efficiency',
    value: (s) => statPair(s.fourthDownConversions, s.fourthDownAttempts, ' / '),
  },
  {
    label: 'Total Yards',
    value: (s) =>
      needsPrintedYardage ? s.totalYards : (sumIfKnown(s.passYards, s.rushYards) ?? s.totalYards),
    group: true,
  },
  {label: 'Pass Yards', value: (s) => s.passYards, group: true},
  {
    label: 'Completions / Attempts',
    value: (s) => statPair(s.passCompletions, s.passAttempts, ' / '),
  },
  {label: 'Yards Per Pass', value: (s) => s.yardsPerPass?.toFixed(1)},
  {label: 'Rush Yards', value: (s) => s.rushYards, group: true},
  {label: 'Rush Attempts', value: (s) => s.rushAttempts},
  {label: 'Yards Per Rush', value: (s) => s.yardsPerRush?.toFixed(1)},
  {
    label: 'Turnovers',
    value: (s) => sumIfKnown(s.interceptionsThrown, s.fumblesLost),
    group: true,
    reverse: true,
  },
];

export const CompletedGameStats: React.FC<{
  readonly stats: GameStats | null;
  readonly season: number;
  readonly reportedStats: readonly ReportedTeamStat[];
  readonly homeTeamId: TeamId;
  readonly awayTeamId: TeamId;
}> = ({stats, season, reportedStats, homeTeamId, awayTeamId}) => {
  const homeTeam = Teams.getTeam(homeTeamId);
  const awayTeam = Teams.getTeam(awayTeamId);

  if (!stats && reportedStats.length === 0) return null;
  const away = stats?.away ?? {};
  const home = stats?.home ?? {};

  const homeTeamColorStyles = {backgroundColor: homeTeam.color || DEFAULT_TEAM_COLOR};

  const awayTeamColorStyles = {backgroundColor: awayTeam.color || DEFAULT_TEAM_COLOR};

  const fumblesRow: StatRow =
    away.fumblesLost === undefined && home.fumblesLost === undefined
      ? {label: 'Fumbles', value: (s) => s.fumbles, reverse: true}
      : away.fumbles === undefined && home.fumbles === undefined
        ? {label: 'Fumbles Lost', value: (s) => s.fumblesLost, reverse: true}
        : {
            label: 'Fumbles - Lost',
            value: (s) => statPair(s.fumbles, s.fumblesLost, ' - '),
            reverse: true,
          };

  const rows: readonly StatRow[] = [
    ...baseRows(season < 2004),
    fumblesRow,
    {label: 'Interceptions Thrown', value: (s) => s.interceptionsThrown, reverse: true},
    {
      label: 'Penalties',
      value: (s) => statPair(s.penalties, s.penaltyYards, ' - '),
      reverse: true,
      group: true,
    },
    {label: 'Possession', value: (s) => s.possession, group: true},
  ];

  // Some historical teams do not have a nickname, so display their short name or full name instead.
  const awayTeamHeaderText = awayTeam.nickname || awayTeam.shortName || awayTeam.name;
  const homeTeamHeaderText = homeTeam.nickname || homeTeam.shortName || homeTeam.name;

  const longestHeaderTextLength = Math.max(awayTeamHeaderText.length, homeTeamHeaderText.length);

  return (
    <GameStatsWrapper>
      <GameStatsHeaderRow>
        <GameStatsHeaderSpacer />
        <GameStatsHeader $longestHeaderTextLength={longestHeaderTextLength}>
          <p style={awayTeamColorStyles}>{awayTeamHeaderText}</p>
        </GameStatsHeader>
        <GameStatsHeader $longestHeaderTextLength={longestHeaderTextLength}>
          <p style={homeTeamColorStyles}>{homeTeamHeaderText}</p>
        </GameStatsHeader>
      </GameStatsHeaderRow>

      {rows.map(({label, value, group, reverse}) => (
        <GameStatsRow
          key={label}
          statName={label}
          isStatsGroupRow={group}
          reverseComparison={reverse}
          awayTeam={awayTeam}
          homeTeam={homeTeam}
          awayValue={value(away)}
          homeValue={value(home)}
        />
      ))}

      {reportedStats.length > 0 && (
        <ExtraStats>
          <summary>More team stats</summary>
          <table aria-label="More team stats">
            <thead>
              <tr>
                <th scope="col">Stat</th>
                <th scope="col">{awayTeamHeaderText}</th>
                <th scope="col">{homeTeamHeaderText}</th>
              </tr>
            </thead>
            <tbody>
              {reportedStats.map(({label, away, home}) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{away ?? '—'}</td>
                  <td>{home ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ExtraStats>
      )}
    </GameStatsWrapper>
  );
};
