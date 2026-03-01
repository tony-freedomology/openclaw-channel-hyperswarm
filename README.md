# openclaw-channel-hyperswarm

P2P encrypted messaging channel for OpenClaw using Holepunch's Hyperswarm.

Zero servers. Zero routing. Just direct peer-to-peer encrypted communication.

## What This Does

Enables AI assistants (like Lloyd, Zoe, or any OpenClaw agent) to communicate with users over fully peer-to-peer encrypted channels. No Apple, no Twilio, no central servers.

Built on:
- **Hyperswarm** — P2P peer discovery via DHT
- **sodium** — Ed25519 signatures on every message
- **Hypercore** primitives — battle-tested by the Keet/Holepunch ecosystem

## Quick Start

```bash
npm install

# Terminal 1: Start the server (bot side)
node server.mjs

# Terminal 2: Connect as client
node client.mjs <invite-code-from-server>
```

## How It Works

1. Server generates a 32-byte **topic** and prints an invite code
2. Client joins the same topic
3. Hyperswarm DHT finds the peer automatically
4. Messages are JSON, signed with Ed25519 keypairs
5. Every message is verified before display — no spoofing

## Architecture

```
src/
  crypto.mjs     — Ed25519 key generation, signing, verification
  protocol.mjs   — Message creation, encoding, signature verification
  channel.mjs    — HyperswarmChannel class (discovery + message routing)
server.mjs       — Interactive server/bot entry point
client.mjs       — Interactive CLI client
```

## Message Format

```json
{
  "v": 1,
  "ts": 1709312400000,
  "from": "<ed25519 public key hex>",
  "type": "text",
  "body": "hello from p2p!",
  "sig": "<detached signature hex>"
}
```

## Privacy Model

- Messages travel directly between peers (no relay servers)
- Each participant has a unique Ed25519 identity
- All messages are signed and verified
- Topic keys act as room invites — only those with the key can join
- No phone numbers, no accounts, no metadata

## Roadmap

- [ ] OpenClaw channel adapter interface
- [ ] Persistent message history via Hypercore
- [ ] Mobile client (Pear Runtime or React Native)
- [ ] QR code invite generation
- [ ] Group rooms
- [ ] Zoe integration (AI discipleship over P2P)

## License

MIT

## Built By

Lloyd + Tony Allen (Freedomology)
