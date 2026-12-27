import {createRootRoute, createRoute, createRouter, Outlet} from '@tanstack/react-router';
import {lazy, Suspense} from 'react';

import {Schedules} from './lib/schedules';
import {getSelectedSeasonFromUrlParam} from './lib/urls';

const rootRoute = createRootRoute({component: () => <Outlet />});

function preloadSchedule(selectedYear?: string): void {
  // Start the season import while the schedule screen loads.
  void Schedules.getForSeason(getSelectedSeasonFromUrlParam(selectedYear));
}

const AsyncFootballScheduleScreen = lazy(() =>
  import('./screens/FootballScheduleScreen').then((module) => ({
    default: module.FootballScheduleScreen,
  }))
);

const AsyncExplorablesScreen = lazy(() =>
  import('./screens/ExplorablesScreen').then((module) => ({default: module.ExplorablesScreen}))
);

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  loader: () => preloadSchedule(),
  component: () => (
    <Suspense fallback={null}>
      <AsyncFootballScheduleScreen />
    </Suspense>
  ),
});

const yearRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$selectedYear',
  loader: ({params}) => preloadSchedule(params.selectedYear),
  component: () => (
    <Suspense fallback={null}>
      <AsyncFootballScheduleScreen />
    </Suspense>
  ),
});

const yearGameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$selectedYear/$selectedGameIndex',
  loader: ({params}) => preloadSchedule(params.selectedYear),
  component: () => (
    <Suspense fallback={null}>
      <AsyncFootballScheduleScreen />
    </Suspense>
  ),
});

const explorablesIndexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/explorables',
  component: () => (
    <Suspense fallback={null}>
      <AsyncExplorablesScreen />
    </Suspense>
  ),
});

const explorablesSlugRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/explorables/$slug',
  component: () => (
    <Suspense fallback={null}>
      <AsyncExplorablesScreen />
    </Suspense>
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  yearRoute,
  yearGameRoute,
  explorablesIndexRoute,
  explorablesSlugRoute,
]);

export const router = createRouter({routeTree});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
