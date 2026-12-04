// Prints a new VAPID key pair for Web Push reminders. Run: node scripts/vapid-keys.mjs
import { generateVapidKeys } from '../workers/reminder/webpush.js';

const { publicKey, privateKey } = await generateVapidKeys();
console.log(`VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey}`);
