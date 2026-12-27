# Cricket Auction Multiplayer

A simple real-time multiplayer cricket auction game for 4–7 players.

## Run locally
1. Install Node.js (version 18 or newer).
2. Open this folder in a terminal.
3. Run `npm install`
4. Run `npm start`
5. Open http://localhost:3000

For friends on different phones, deploy this project to a Node.js hosting service that supports WebSockets (for example, Render). Use the repository's root directory, build command `npm install`, start command `npm start`. After deployment, share the public site link. One player creates a room and shares the 4-letter room code; the others join using that code.

## Rules
- Host chooses T20, ODI, Test or IPL.
- 4–7 players per room.
- Each starts with ₹80 Cr.
- Host nominates players. Everyone can bid.
- Bids rise by at least ₹0.5 Cr. A 15-second timer runs after a bid.
- Exactly 11 players per team; auction ends when every team has 11.
- Final score is a simple fun rating based on player ratings and role balance.

This starter uses in-memory rooms. If the server restarts, active rooms are lost. For persistent rooms, a database would be needed.
