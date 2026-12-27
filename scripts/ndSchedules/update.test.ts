import assert from 'node:assert/strict';
import {test} from 'node:test';

import {GameInfo, GameResult} from '../../website/src/models/games.models';
import {TeamId} from '../../website/src/models/teams.models';
import {ND_HEAD_COACH} from '../lib/constants';
import {Polls} from '../lib/polls';
import {updateGames} from './update';

const smu: GameInfo = {
  date: '2000-01-01',
  opponentId: TeamId.SMU,
  isHomeGame: true,
  result: GameResult.Win,
  espnGameId: 123,
};

const pending: GameInfo = {
  date: 'TBD',
  opponentId: 'CFP' as TeamId,
  isBowlGame: true,
  isHomeGame: false,
};

function scheduleResponse() {
  return Response.json({
    events: [
      {
        id: '123',
        competitions: [
          {
            status: {type: {completed: true}},
            competitors: [
              {id: '87', homeAway: 'home', score: {value: 24}},
              {id: '2567', homeAway: 'away', score: {value: 3}},
            ],
          },
        ],
      },
    ],
  });
}

test('repairs an old result and leaves a playoff placeholder untouched', async (t) => {
  const requests = t.mock.method(globalThis, 'fetch', async () => scheduleResponse());
  const {confirmedGames, pendingGames} = await updateGames([smu, pending]);
  assert.equal(requests.mock.callCount(), 2);
  assert.deepEqual(pendingGames, [pending]);
  assert.equal(confirmedGames.length, 1);
  assert.equal(confirmedGames[0].headCoach, ND_HEAD_COACH);
  assert.deepEqual(confirmedGames[0].records, {
    home: {overall: '1-0', home: '1-0', away: '0-0', neutral: '0-0'},
    away: {overall: '0-1', home: '0-0', away: '0-1', neutral: '0-0'},
  });
});

test('preserves an explicit coach and never assigns a coach before a result', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => scheduleResponse());
  const existing = await updateGames([{...smu, headCoach: 'Interim coach'}]);
  assert.equal(existing.confirmedGames[0].headCoach, 'Interim coach');
  const upcoming = await updateGames([{...smu, date: '2099-01-01', result: undefined}]);
  assert.equal(upcoming.confirmedGames[0].headCoach, undefined);
});

test('rejects misaligned games instead of shifting records', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => scheduleResponse());
  await assert.rejects(updateGames([pending, smu]), /unresolved bowl game/);
  await assert.rejects(updateGames([{...smu, espnGameId: 456}]), /Unexpected ESPN game ID/);
  await assert.rejects(updateGames([smu, smu]), /ESPN is missing games/);
  await assert.rejects(updateGames([]), /Manually add new game/);
});

test('ignores undated and future poll columns without shifting published rankings', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response(`
    <div class="mw-heading"><h2>AP Poll</h2></div>
    <div><table>
      <tr><th>#</th><th>Preseason</th><th></th><th>Sep 1</th><th>Dec 1</th><th>#</th></tr>
      <tr><td>Texas</td><td>Ignored</td><td>Notre Dame</td><td>Future</td></tr>
      <tr></tr><tr></tr>
    </table></div>`)
  );
  t.mock.method(Date, 'now', () => Date.parse('2026-10-01'));
  const polls = await Polls.scrapeForSeason(2026);
  assert.deepEqual(
    polls.ap.map(({teams}) => Object.keys(teams)),
    [['Texas'], ['Notre Dame']]
  );
});
