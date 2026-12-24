import { authorize } from './auth';
import { schedulePrayers, rotateLogIfNeeded } from './core';
import { notify } from './notify';

// Local entry point. `npm start` only signs in to Google and saves token.json; it
// doesn't touch the calendar. A local checkout's location.json is frozen at the
// last `git pull`, so scheduling from it can replace correct events with times
// for a city you've since left. GitHub Actions (runOnce.ts) owns the calendar.
// To schedule from here anyway: `npm start -- --schedule`.
async function main() {
  rotateLogIfNeeded();

  const auth = await authorize();
  console.log('Authorized.');

  if (!process.argv.includes('--schedule')) {
    console.log(
      'Signed in. Calendar left unchanged: GitHub Actions schedules the prayers.'
    );
    return;
  }

  const summary = await schedulePrayers(auth);
  console.log(summary);
  console.log('Done — check your Google Calendar.');
}

main().catch(async (err) => {
  console.error('Error:', err);

  // Surface failures as a macOS notification so they don't go unnoticed.
  const isAuth = String(err?.message ?? err).includes('invalid_grant');
  const message = isAuth
    ? 'Google login expired. Open Terminal and re-run to sign in again.'
    : 'Local run failed. Check your connection and re-run.';
  await notify('Salah Planner', message);

  process.exit(1);
});
