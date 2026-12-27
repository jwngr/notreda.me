import styled from 'styled-components';

import clearDayIcon from '../../images/weather/clear-day.svg?no-inline';
import clearNightIcon from '../../images/weather/clear-night.svg?no-inline';
import cloudyIcon from '../../images/weather/cloudy.svg?no-inline';
import fogIcon from '../../images/weather/fog.svg?no-inline';
import partlyCloudyDayIcon from '../../images/weather/partly-cloudy-day.svg?no-inline';
import partlyCloudyNightIcon from '../../images/weather/partly-cloudy-night.svg?no-inline';
import rainIcon from '../../images/weather/rain.svg?no-inline';
import snowIcon from '../../images/weather/snow.svg?no-inline';
import type {GameWeather} from '../../models/games.models';

const IconImage = styled.img`
  /* Keep the original 24px line box and the glyphs that extend beyond it. */
  height: 34.7227px;
  margin-block: -5.36135px;
`;

const icons = new Map([
  ['clear-day', {src: clearDayIcon, label: 'Clear, day'}],
  ['clear-night', {src: clearNightIcon, label: 'Clear, night'}],
  ['partly-cloudy-day', {src: partlyCloudyDayIcon, label: 'Partly cloudy'}],
  ['partly-cloudy-night', {src: partlyCloudyNightIcon, label: 'Partly cloudy'}],
  ['cloudy', {src: cloudyIcon, label: 'Cloudy'}],
  ['fog', {src: fogIcon, label: 'Fog'}],
  ['rain', {src: rainIcon, label: 'Rain'}],
  ['snow', {src: snowIcon, label: 'Snow'}],
]);

interface WeatherIconProps {
  readonly condition: GameWeather['icon'];
}

export function WeatherIcon({condition}: WeatherIconProps) {
  const icon = icons.get(condition);
  if (!icon) return null;

  return <IconImage src={icon.src} alt={icon.label} title={icon.label} />;
}
