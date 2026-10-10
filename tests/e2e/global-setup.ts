import { config as loadEnv } from 'dotenv';
import { disableAllAutoAccept } from '../integration/helpers';

export default async function globalSetup(): Promise<void> {
  loadEnv({ path: '.env.local' });
  // Leftover auto-accept reviewers from other specs/tests must not claim tickets in the E2E run.
  await disableAllAutoAccept();
}
