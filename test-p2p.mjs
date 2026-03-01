import createTestnet from '@hyperswarm/testnet';
import Hyperswarm from 'hyperswarm';
import crypto from 'node:crypto';
import b4a from 'b4a';
import { loadOrCreateIdentity } from './src/crypto.mjs';
import { createMessage, encodeMessage, decodeMessage, verifyMessage } from './src/protocol.mjs';

const testnet = await createTestnet(3);
const topic = crypto.randomBytes(32);

const id1 = await loadOrCreateIdentity('.test-server.json');
const id2 = await loadOrCreateIdentity('.test-client.json');

const swarm1 = new Hyperswarm(testnet);
const swarm2 = new Hyperswarm(testnet);

swarm1.on('connection', (conn) => {
  console.log('[SERVER] peer connected!');
  let buf = '';
  conn.on('data', (data) => {
    buf += b4a.toString(data);
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const msg = decodeMessage(b4a.from(line + '\n'));
        if (verifyMessage(msg)) console.log('[SERVER GOT]:', msg.body);
      } catch(e) { console.log('server parse err:', e.message); }
    }
  });
  const msg = createMessage({ publicKey: id1.publicKey, secretKey: id1.secretKey, body: 'hello from server over P2P!' });
  conn.write(encodeMessage(msg));
  console.log('[SERVER] sent message');
});

swarm2.on('connection', (conn) => {
  console.log('[CLIENT] peer connected!');
  let buf = '';
  conn.on('data', (data) => {
    buf += b4a.toString(data);
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const msg = decodeMessage(b4a.from(line + '\n'));
        if (verifyMessage(msg)) console.log('[CLIENT GOT]:', msg.body);
      } catch(e) { console.log('client parse err:', e.message); }
    }
  });
  setTimeout(() => {
    const msg = createMessage({ publicKey: id2.publicKey, secretKey: id2.secretKey, body: 'hello from client over P2P!' });
    conn.write(encodeMessage(msg));
    console.log('[CLIENT] sent message');
  }, 500);
});

swarm1.join(topic, { server: true, client: false });
await swarm1.flush();
console.log('Server joined topic');

swarm2.join(topic, { server: false, client: true });
await swarm2.flush();
console.log('Client joined topic');

setTimeout(async () => {
  console.log('\n=== TEST COMPLETE ===');
  await swarm1.destroy();
  await swarm2.destroy();
  await testnet.destroy();
  process.exit(0);
}, 5000);
