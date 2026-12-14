# Sketch & Sabotage — Project Engineering Rules

These engineering rules are **non-negotiable** for all future tasks and contributors working on **Sketch & Sabotage**:

1. **Monorepo Layout**
   - `/client`: Next.js (App Router), TypeScript, Tailwind CSS.
   - `/server`: Node.js, Express, Socket.io, TypeScript.

2. **Normalized Coordinates**
   - All HTML5 Canvas stroke coordinates **MUST** be stored and transmitted as normalized floats (`0.0` to `1.0` relative to canvas width and height) so drawings render identically across mobile portrait and desktop screens.

3. **Server Authority**
   - The server is the single source of truth for game timers, scores, Ink Coins, and `secretWord`.
   - **NEVER** send `secretWord` to non-drawing clients.

4. **Viewport & UI**
   - Lock the active game screen to `100dvh` with zero page scrolling.
   - Design a **Tactile Tabletop & Sketchbook** party-game aesthetic: a Royal Cobalt/Indigo tabletop surface (`#3B4CCA`) with subtle dot-grid texture, warm cream cardstock panels (`#FFFDF7` and `#F4EFE6`), ink-black typography (`#18181B`), bold comic-ink borders (`2.5px solid #18181B`), and hard offset shadows (`4px 4px 0px #18181B`). Use `Fredoka` for headings/timers/buttons/word tiles and `Plus Jakarta Sans` for UI copy/chat (reserve monospace strictly for the 5-character room code badge). Avoid neon glows, dark-mode boilerplate, and glassmorphic blur.

5. **Incremental Verification**
   - Keep modules clean and separated so each feature can be tested independently.
