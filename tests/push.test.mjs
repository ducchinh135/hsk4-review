// Unit tests for the client's push helpers. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_HOUR, HOURS, pushState, urlBase64ToUint8Array } from '../src/push.js';

test('urlBase64ToUint8Array() decodes base64url, with or without padding', () => {
  assert.deepEqual([...urlBase64ToUint8Array('AQID')], [1, 2, 3]);
  assert.deepEqual([...urlBase64ToUint8Array('-_8')], [251, 255]);
  assert.deepEqual([...urlBase64ToUint8Array('')], []);
});

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36';

test('pushState() tells what the Settings page should offer', () => {
  assert.equal(pushState({ userAgent: MAC, hasPush: true, standalone: false, permission: 'default' }), 'ready');
  assert.equal(pushState({ userAgent: MAC, hasPush: true, standalone: false, permission: 'denied' }), 'denied');
  assert.equal(pushState({ userAgent: MAC, hasPush: false, standalone: false, permission: 'default' }), 'unsupported');
  assert.equal(pushState({ userAgent: IPHONE, hasPush: false, standalone: false, permission: 'default' }), 'ios-install', 'iPhone in Safari: add to Home Screen first');
  assert.equal(pushState({ userAgent: IPHONE, hasPush: true, standalone: true, permission: 'default' }), 'ready');
  assert.equal(pushState({ userAgent: IPHONE, hasPush: true, standalone: false, permission: 'default' }), 'ios-install');
});

test('the reminder hours are 0-23 and default to 20:00', () => {
  assert.equal(HOURS.length, 24);
  assert.equal(DEFAULT_HOUR, 20);
});

test('pushState() treats an iPad (which says Macintosh but has touch) like an iPhone', () => {
  assert.equal(pushState({ userAgent: MAC, hasPush: false, standalone: false, permission: 'default', maxTouchPoints: 5 }), 'ios-install');
  assert.equal(pushState({ userAgent: MAC, hasPush: true, standalone: false, permission: 'default', maxTouchPoints: 0 }), 'ready');
});
