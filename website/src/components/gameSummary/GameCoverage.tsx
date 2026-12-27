import {format} from 'date-fns/format';
import React from 'react';
import styled from 'styled-components';

import {getDateFromGame, isMidnight} from '../../lib/datetime';
import {assertNever, getTimeZoneString, getTvChannelUrl} from '../../lib/utils';
import {GameInfo, TVNetwork} from '../../models/games.models';
import {FlexColumn, FlexRow} from '../common/Flex';
import {StatsSection} from '../common/StatsSection';
import {TVNetworkLogo} from '../common/TVNetworkLogo';
import {Location} from './Location';

const CoverageInnerWrapper = styled(FlexRow).attrs({justify: 'center'})`
  width: 100%;
  height: 100%;
  flex-wrap: wrap;
  gap: 12px 16px;

  p {
    font-size: 16px;
    font-family: 'Inter', serif;
    margin-bottom: 4px;
  }

  p:last-of-type {
    margin-bottom: 0;
  }
`;

const ChannelLogos = styled(FlexRow).attrs({justify: 'center', align: 'center'})`
  flex-shrink: 0;
  gap: 12px;
`;

interface DateAndTimeWrapperProps {
  readonly align: 'center' | 'start';
}

const DateAndTimeWrapper = styled(FlexColumn).attrs({justify: 'center'})<DateAndTimeWrapperProps>``;

interface ChannelLogoProps {
  readonly $network: TVNetwork;
}

const ChannelLogo = styled.div<ChannelLogoProps>`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  img {
    display: block;
    width: ${({$network}) => {
      switch ($network) {
        case TVNetwork.ABC:
        case TVNetwork.CBS:
        case TVNetwork.TNT:
        case TVNetwork.NBC:
          return '32px';
        case TVNetwork.CBSSN:
        case TVNetwork.CSTV:
        case TVNetwork.ESPN2:
        case TVNetwork.Peacock:
          return '80px';
        case TVNetwork.ACCN:
          return '72px';
        case TVNetwork.ESPN:
        case TVNetwork.Pac12Network:
          return '60px';
        case TVNetwork.HBOMax:
        case TVNetwork.TruTV:
        case TVNetwork.NBCSN:
        case TVNetwork.USA:
          return '44px';
        case TVNetwork.RAYCOM:
          return '40px';
        case TVNetwork.FOX:
        case TVNetwork.KATZ:
        case TVNetwork.SportsChannel:
        case TVNetwork.WGN_TV:
        case TVNetwork.Unknown:
          return '40px';
        case TVNetwork.TBS:
          return '28px';
        default:
          assertNever($network);
      }
    }};
  }

  & > p {
    margin: 0;
  }

  @media (max-width: 600px) {
    img {
      max-width: 45px;
    }
  }
`;

const CanceledText = styled.p`
  color: ${({theme}) => theme.colors.red};
`;

const coverageLocationWrapperSmallerStyles = `
  flex-direction: column;
  align-items: initial;
  justify-content: initial;

  & > div {
    flex: 1;
    max-width: 100%;
  }

  & > div:first-of-type {
    margin-right: 0;
    margin-bottom: 32px;
  }

  & > div:last-of-type {
    margin-left: 0;
  }
`;

const GameCoverageWrapper = styled(FlexRow).attrs({justify: 'center'})`
  width: 100%;

  & > div {
    flex: 1;
    max-width: calc(50% - 6px);
  }

  & > div:first-of-type {
    margin-right: 6px;
    margin-bottom: 0;
  }

  & > div:last-of-type {
    margin-left: 6px;
  }

  @media (max-width: 1200px) and (min-width: 950px) {
    ${coverageLocationWrapperSmallerStyles}
  }

  @media (max-width: 600px) {
    ${coverageLocationWrapperSmallerStyles}
  }
`;

export const GameCoverage: React.FC<{readonly game: GameInfo; readonly season: number}> = (
  args
) => {
  const {game, season} = args;

  const isGameOver = !!game.result;

  const gameDate = getDateFromGame(game.date);

  let mainContent: React.ReactNode;
  if (gameDate === 'TBD') {
    mainContent = <p>Date and time to be determined</p>;
  } else if (game.isCanceled) {
    mainContent = <CanceledText>Canceled</CanceledText>;
  } else if (game.isPostponed) {
    mainContent = <p>Postponed</p>;
  } else {
    const dateString = format(gameDate, 'E, MMMM d, yyyy');
    const timeString = isMidnight(gameDate)
      ? 'Time TBD'
      : `${format(gameDate, 'h:mm a')} ${getTimeZoneString(gameDate)}`;

    // Display the TV channel information for games which have it as well as all future games (if no
    // channel is set yet, a default icon will be used).
    let tvCoverageContent: React.ReactNode = null;
    const isFutureGameWithoutCoverage = !isGameOver && !game.coverage;
    if (isFutureGameWithoutCoverage) {
      tvCoverageContent = (
        <ChannelLogos>
          <ChannelLogo $network={TVNetwork.Unknown}>
            <TVNetworkLogo network={TVNetwork.Unknown} />
          </ChannelLogo>
        </ChannelLogos>
      );
    } else if (game.coverage && game.coverage.length > 0) {
      // Otherwise, display the TV channel icons.
      const networks = game.coverage;

      const channelLogo = (
        <ChannelLogos>
          {networks.map((network, index) => (
            <ChannelLogo key={`${network}-${index}`} $network={network}>
              <TVNetworkLogo network={network} />
            </ChannelLogo>
          ))}
        </ChannelLogos>
      );

      // For future games, link to the primary network's streaming site
      const primaryNetwork = networks[0];
      const channelUrl = getTvChannelUrl(primaryNetwork);
      tvCoverageContent =
        isGameOver || !channelUrl ? (
          channelLogo
        ) : (
          <a href={channelUrl} target="_blank" rel="noopener noreferrer">
            {channelLogo}
          </a>
        );
    }

    // TODO(feature): Add tooltip with game time info in both the user's local timezone and the
    // actual game time zone.
    mainContent = (
      <>
        {tvCoverageContent}
        <DateAndTimeWrapper align={tvCoverageContent ? 'center' : 'start'}>
          <p>{dateString}</p>
          {timeString ? <p>{timeString}</p> : null}
        </DateAndTimeWrapper>
      </>
    );
  }

  return (
    <GameCoverageWrapper>
      <StatsSection title={game.coverage || !game.result ? 'Coverage' : 'Date'}>
        <CoverageInnerWrapper>{mainContent}</CoverageInnerWrapper>
      </StatsSection>
      <Location game={game} season={season} />
    </GameCoverageWrapper>
  );
};
