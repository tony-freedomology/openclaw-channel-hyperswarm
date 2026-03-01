# openclaw-channel-hyperswarm

## What This Is
An OpenClaw channel plugin that enables P2P encrypted messaging over Hyperswarm.
No servers, no Apple, no central routing. Just direct peer-to-peer communication.

## Architecture
- Uses Hyperswarm for peer discovery and connection
- Uses Hypercore for append-only message logs (persistent history)
- Uses sodium-universal for ed25519 identity keypairs and message signing
- Each conversation is a unique 32-byte topic
- Messages are JSON over the Hyperswarm connection (keep it simple for v1)

## What To Build

### 1. Core Library (src/index.mjs)
- HyperswarmChannel class
- Methods: start(), stop(), send(message), onMessage(callback)
- Identity: generate or load ed25519 keypair
- Discovery: join a topic, find peers
- Messages: JSON with { v, ts, from, type, body, sig }

### 2. Server Side (server.mjs) 
- Standalone script that runs on Mac Mini
- Joins a topic and listens for messages
- Pipes inbound messages to stdout (for OpenClaw integration)
- Reads stdin for outbound messages
- This is the "bot" side

### 3. Client Side (client.mjs)
- Simple CLI chat client
- Connect to same topic as server
- Send/receive messages in terminal
- Show message history

### 4. Invite System
- Generate invite: creates topic + encodes as base64 string or QR
- Accept invite: decode and join topic

## npm Dependencies
- hyperswarm
- hypercore
- hyperbee (for metadata/presence, optional v1)
- sodium-universal
- b4a (buffer utils)
- compact-encoding (optional, can use JSON for v1)

## Keep It Simple
This is v1. Get two nodes talking over encrypted P2P. 
No Pear runtime needed yet. Just pure Node.js.
A working demo > perfect architecture.

## Message Format (v1 - JSON)
```json
{
  "v": 1,
  "ts": 1234567890,
  "from": "<hex public key>",
  "type": "text",
  "body": "hello world",
  "sig": "<hex signature>"
}
```

## File Structure
```
openclaw-channel-hyperswarm/
  package.json
  src/
    channel.mjs      // Core HyperswarmChannel class
    crypto.mjs        // Key generation, signing, verification
    protocol.mjs      // Message encoding/decoding
  server.mjs          // Bot/server entry point
  client.mjs          // CLI client entry point
  README.md
```
