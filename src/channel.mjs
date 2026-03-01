import Hyperswarm from 'hyperswarm';
import b4a from 'b4a';
import crypto from 'node:crypto';
import { loadOrCreateIdentity } from './crypto.mjs';
import { createMessage, encodeMessage, decodeMessage, verifyMessage } from './protocol.mjs';

export class HyperswarmChannel {
  constructor(opts = {}) {
    this.identityPath = opts.identityPath;
    this.identity = null;
    this.swarm = null;
    this.topic = opts.topic || null;
    this.connections = new Set();
    this._onMessage = opts.onMessage || (() => {});
    this._onPeer = opts.onPeer || (() => {});
  }

  async start() {
    this.identity = await loadOrCreateIdentity(this.identityPath);
    this.swarm = new Hyperswarm();

    this.swarm.on('connection', (conn, info) => {
      this.connections.add(conn);
      this._onPeer(info);

      let buf = '';
      conn.on('data', (data) => {
        buf += b4a.toString(data);
        const lines = buf.split('\n');
        buf = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const msg = decodeMessage(b4a.from(line + '\n'));
            const valid = verifyMessage(msg);
            if (valid) this._onMessage(msg, conn);
          } catch (e) { /* ignore malformed */ }
        }
      });

      conn.on('close', () => this.connections.delete(conn));
      conn.on('error', () => this.connections.delete(conn));
    });

    if (!this.topic) this.topic = crypto.randomBytes(32);

    this.swarm.join(this.topic, { server: true, client: true });
    await this.swarm.flush();
    return this;
  }

  send(text) {
    const msg = createMessage({ publicKey: this.identity.publicKey, secretKey: this.identity.secretKey, body: text });
    const encoded = encodeMessage(msg);
    for (const conn of this.connections) conn.write(encoded);
    return msg;
  }

  get inviteCode() { return this.topic ? b4a.toString(this.topic, 'hex') : null; }
  get publicKeyHex() { return this.identity ? b4a.toString(this.identity.publicKey, 'hex') : null; }
  get peerCount() { return this.connections.size; }

  async stop() {
    for (const conn of this.connections) conn.destroy();
    this.connections.clear();
    if (this.swarm) await this.swarm.destroy();
  }
}
