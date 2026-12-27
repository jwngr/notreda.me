import React from 'react';
import styled from 'styled-components';

import {formatGameLocationAsString, getGameLocation} from '../../lib/locations';
import {GameInfo} from '../../models/games.models';
import {CollegeGameDayBadge} from '../CollegeGameDayBadge';
import {FlexColumn, FlexRow} from '../common/Flex';
import {StatsSection} from '../common/StatsSection';
import {WeatherIcon} from '../common/WeatherIcon';
import {ShamrockSeriesBadge} from '../ShamrockSeriesBadge';

const DetailShamrockSeriesBadge = styled.span`
  display: flex;
  margin-top: 4px;
`;

const DetailCollegeGameDayBadge = styled.span`
  display: flex;
  margin-top: 4px;
`;

const LocationInnerWrapper = styled(FlexRow).attrs({justify: 'center'})`
  width: 100%;
  height: 100%;

  p {
    font-size: 16px;
    font-family: 'Inter', serif;
    margin-bottom: 4px;
  }

  p:last-of-type {
    margin-bottom: 0;
  }
`;

const WeatherWrapper = styled(FlexColumn).attrs({align: 'center'})`
  margin-right: 16px;
`;

const Temperature = styled.p`
  margin-top: 4px;
  font-size: 18px !important;
  font-family: 'Inter', serif;
`;

interface StadiumLocationWrapperProps {
  readonly center: boolean;
}

const StadiumLocationWrapper = styled(FlexColumn).attrs({
  justify: 'center',
})<StadiumLocationWrapperProps>`
  align-items: ${({center}) => (center ? 'center' : 'start')};
  text-align: center;
`;

export const Location: React.FC<{readonly game: GameInfo; readonly season: number}> = (props) => {
  const {game, season} = props;

  const computedLocation = getGameLocation({game, season});
  const locationString = formatGameLocationAsString({
    location: computedLocation,
    tbdText: 'Location to be determined',
  });

  const stadiumString = computedLocation === 'TBD' ? null : computedLocation?.stadium;

  let weatherContent: React.ReactNode | null = null;
  if (game.weather) {
    weatherContent = (
      <WeatherWrapper>
        <WeatherIcon condition={game.weather.icon} />
        <Temperature>{game.weather.temperature}&deg;F</Temperature>
      </WeatherWrapper>
    );
  }

  return (
    <StatsSection title="Location">
      <LocationInnerWrapper>
        {weatherContent}
        <StadiumLocationWrapper center={!weatherContent}>
          {game.nickname ? <p>{game.nickname}</p> : null}
          {stadiumString ? <p>{stadiumString}</p> : null}
          <p>{locationString}</p>
          {game.isShamrockSeries ? (
            <DetailShamrockSeriesBadge>
              <ShamrockSeriesBadge showLabel />
            </DetailShamrockSeriesBadge>
          ) : null}
          {game.isCollegeGameDay ? (
            <DetailCollegeGameDayBadge>
              <CollegeGameDayBadge showLabel />
            </DetailCollegeGameDayBadge>
          ) : null}
        </StadiumLocationWrapper>
      </LocationInnerWrapper>
    </StatsSection>
  );
};
