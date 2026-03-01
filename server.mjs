#!/usr/bin/env node
import b4a from 'b4a';
import { HyperswarmChannel } from './src/channel.mjs';
import readline from 'node:readline';

const channel = new HyperswarmChannel({
  identityPath: '.server-identity.json',
  onMessage(msg) {
    const short = msg.from.slice(0, 8);
    console.log(`\n[${short}...] ${msg.body}`);
    rl.prompt();
  },
  onPeer() {
    console.log(`\n>> peer connected! (${channel.peerCount} total)`);
    rl.prompt();
  }
});

await channel.start();

console.log('=== HYPERSWARM P2P SERVER ===');
console.log(`Your public key: ${channel.publicKeyHex.slice(0, 16)}...`);
console.log(`\nINVITE CODE (share this with the client):\n${channel.inviteCode}\n`);
console.log('Waiting for peers... Type messages below.\n');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.setPrompt('server> ');
rl.prompt();

rl.on('line', (line) => {
  if (line.trim()) {
    channel.send(line.trim());
  }
  rl.prompt();
});

rl.on('close', async () => {
  console.log('\nShutting down...');
  await channel.stop();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\nShutting down...');
  await channel.stop();
  process.exit(0);
});
