import React from 'react';
import styled from 'styled-components';

import clearDayIcon from '../../images/weather/clear-day.svg?no-inline';
import clearNightIcon from '../../images/weather/clear-night.svg?no-inline';
import cloudyIcon from '../../images/weather/cloudy.svg?no-inline';
import fogIcon from '../../images/weather/fog.svg?no-inline';
import partlyCloudyDayIcon from '../../images/weather/partly-cloudy-day.svg?no-inline';
import partlyCloudyNightIcon from '../../images/weather/partly-cloudy-night.svg?no-inline';
import rainIcon from '../../images/weather/rain.svg?no-inline';
import snowIcon from '../../images/weather/snow.svg?no-inline';
import {formatGameLocationAsString, getGameLocation} from '../../lib/locations';
import {GameInfo} from '../../models/games.models';
import {CollegeGameDayBadge} from '../CollegeGameDayBadge';
import {FlexColumn, FlexRow} from '../common/Flex';
import {StatsSection} from '../common/StatsSection';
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

const WeatherIcon = styled.img`
  /* Keep the original 24px line box and the glyphs that extend beyond it. */
  height: 34.7227px;
  margin-block: -5.36135px;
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

const _getWeatherInfo = (
  weatherIcon: string
): {readonly icon: string; readonly text: string} | null => {
  let icon;
  let text;
  // TODO: Introduce a proper `WeatherType` enum.
  switch (weatherIcon) {
    case 'clear-day':
      icon = clearDayIcon;
      text = 'Clear, day';
      break;
    case 'clear-night':
      icon = clearNightIcon;
      text = 'Clear, night';
      break;
    case 'partly-cloudy-day':
      icon = partlyCloudyDayIcon;
      text = 'Partly cloudy';
      break;
    case 'partly-cloudy-night':
      icon = partlyCloudyNightIcon;
      text = 'Partly cloudy';
      break;
    case 'cloudy':
      icon = cloudyIcon;
      text = 'Cloudy';
      break;
    case 'fog':
      icon = fogIcon;
      text = 'Fog';
      break;
    case 'rain':
      icon = rainIcon;
      text = 'Rain';
      break;
    case 'snow':
      icon = snowIcon;
      text = 'Snow';
      break;
    case 'unknown':
    default:
      return null;
  }

  return {icon, text};
};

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
    const weatherInfo = _getWeatherInfo(game.weather.icon);
    weatherContent = (
      <WeatherWrapper>
        {weatherInfo && (
          <WeatherIcon
            src={weatherInfo.icon}
            alt={weatherInfo.text}
            title={`Weather forecast at kickoff: ${weatherInfo.text}`}
          />
        )}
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
