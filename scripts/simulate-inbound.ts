import { config } from 'dotenv';
config({ path: '.env.local' });

const [alias, from] = process.argv.slice(2);
if (!alias || !from) {
  console.error('Usage: tsx scripts/simulate-inbound.ts <alias> <from-email>');
  process.exit(1);
}
const res = await fetch(`${process.env.APP_URL}/api/verify/inbound`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-inbound-secret': process.env.INBOUND_SECRET ?? '' },
  body: JSON.stringify({ From: from, To: alias, Subject: 'Verify', SpfPass: true, DkimPass: true }),
});
console.log(res.status, await res.text());
