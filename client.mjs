#!/usr/bin/env node
import b4a from 'b4a';
import { HyperswarmChannel } from './src/channel.mjs';
import readline from 'node:readline';

const invite = process.argv[2];
if (!invite || invite.length !== 64) {
  console.error('Usage: node client.mjs <invite-code>');
  console.error('  invite-code: 64-char hex string from server');
  process.exit(1);
}

const topic = b4a.from(invite, 'hex');

const channel = new HyperswarmChannel({
  identityPath: '.client-identity.json',
  topic,
  onMessage(msg) {
    const short = msg.from.slice(0, 8);
    console.log(`\n[${short}...] ${msg.body}`);
    rl.prompt();
  },
  onPeer() {
    console.log(`\n>> connected to peer! (${channel.peerCount} total)`);
    rl.prompt();
  }
});

await channel.start();

console.log('=== HYPERSWARM P2P CLIENT ===');
console.log(`Your public key: ${channel.publicKeyHex.slice(0, 16)}...`);
console.log(`Joined topic: ${invite.slice(0, 16)}...`);
console.log('Looking for peers...\n');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.setPrompt('client> ');
rl.prompt();

rl.on('line', (line) => {
  if (line.trim()) {
    channel.send(line.trim());
  }
  rl.prompt();
});

rl.on('close', async () => {
  console.log('\nDisconnecting...');
  await channel.stop();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\nDisconnecting...');
  await channel.stop();
  process.exit(0);
});
