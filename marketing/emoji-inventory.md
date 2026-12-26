# BraveVoice — Emoji Inventory

Every emoji used in the app source (excludes `node_modules`, `ios/`, `android/`).
**147 distinct glyphs, 327 occurrences.** Grouped by where they live so each can be
swapped for custom BraveVoice art. The handful at the bottom are typographic symbols
(drawn as text, not color emoji) — flagged separately since they may not need art.

---

## 1. Fin's Closet cosmetics — `content/finItems.ts` (44)
These drive the closet grid chips (and the legacy image Fin). Prime candidates for custom art.

| Slot | Emoji → Item |
|------|--------------|
| **Hats** | 🧢 Winter Beanie · 🎉 Party Hat · 🎧 Headphones · 🎓 Grad Cap · 🐻 Bear Ears · 🌸 Flower Crown · 🤠 Cowboy Hat · 🏴‍☠️ Pirate Hat · 🧙 Wizard Hat · 👑 Gold Crown · 🚀 Space Helmet |
| **Outfits (tops)** | 👕 Classic Tee · 🧥 Cozy Hoodie · 👖 Overalls · 🏀 Sports Jersey · 🥼 Lab Coat · 🥋 Karate Gi · 🧥 Raincoat · 👨‍🚀 Space Suit |
| **Colors** | ❤️ Red · 🧡 Orange · 💛 Yellow · 💚 Green · 🩵 Teal · 💜 Purple · 💗 Pink |
| **Patterns** | 🦓 Stripes · 🔴 Polka Dots · ❄️ Snowflakes · ✨ Stars · 💗 Hearts · 🌿 Camo · 🌈 Rainbow |
| **Accessories** | 🧣 Scarf · 🎀 Bow Tie · 👔 Necktie · 🎽 Coach Whistle · 🥇 Gold Medal · 🎒 Backpack · 🦸 Hero Cape |
| **Scenes** | 🌼 Meadow · 🌅 Sunset · 🌌 Aurora Sky · 🏘️ Snowy Village · 🪐 Outer Space · 🧊 Ice Cave |

## 2. HQ / room items — `content/hqItems.ts` (8)
🔥 · 🐠 · 📚 · 🛋️ · 🏮 · 🪴 · 🛷 · ⛄

## 3. Games catalog tiles — `constants/new-games-catalog.ts` (30)
🧩 · 🃏 · 🎯 · 🎲 · ⭕ · 🔵 · 🔨 · 🎵 · 🧊 · 🎈 · 🎳 · 🏁 · 🐟 · ✂️ · ✏️ · ⚫ · 🎣 · 🎨 · 🎙️ · 🔤 · 🎩 · 🎡 · ❓ · 🔍 · 🧠 · ⚪ · 🐧 · ⬜ · 🚢 · 🎚️

## 4. Diagnostic picture-words — `content/diagnosticWords.ts` (26)
Emoji used as picture cards for target words.
✏️ · ⚽ · 🪑 · 🐶 · 🐱 · 👧 · ☀️ · 🐟 · 🚐 · 👟 · 🐭 · 👃 · 🌙 · 🪺 · 🍎 · ☂️ · 🐘 · 🍦 · ⭐ · 🌳 · 🐍 · ☁️ · 🦁 · 🐰 · 💡 · 🌧️

## 5. Therapist strategy icons — `constants/therapist-data.ts` (5)
🌬️ (easy onset) · 🐢 (slow speech) · 🎈 · 🔁 · 🪶 (light contact)

## 6. In-game pieces — `components/games/*.tsx`
Tokens, cards and props inside specific games:
- **Sea creatures** (memory-match, memory-find, fishing, twenty-questions): 🐟 🐠 🐳 🦭 🐙 🦈 🐚 🐋 🐻 🐾
- **Card suits** (go-fish): ♥ ♦ ♠ ♣
- **Rock-paper-scissors**: 🪨 ✂️ 📄 ❔
- **Smooth-sailing slider**: ☀️ 🌊 💧 🌤️ ⛵
- **Board/race pieces**: 🚩 (maze) · 🏆 (snakes-and-ladders) · 🎲 · 🏁 · 💎 (minesweeper) · ⏸ 🔄 (cancellation) · ⚙️ (settings in games) · 🐧 (penguin token, many games)

## 7. Universal reward / feedback emoji (reused app-wide — highest impact)
| Emoji | Meaning | Used |
|-------|---------|------|
| 🎉 | Celebration / win | ~46× across nearly every game + screens |
| ⭐ / 🌟 | Stars earned | games, progress, speech-analysis |
| ✨ | Sparkle / unlock | pulse-word, kit, strategy modals |
| 🏅 / 🥇 / 🏆 | Medals / trophy | word games, snakes-and-ladders |
| 💪 | "Strong voice" | pulse/meter/memory/checkers games |
| 🎤 | Mic / speak | game-frame, several games |
| 🔒 | Locked item | closet, profile, game-badge, modals |
| 🐧 | Fin / penguin fallback token | ~16 games |
| 🌱 | Growth (therapist view) · 💜 header · 💡 hint | misc |

---

## 8. Typographic symbols (text glyphs, not color emoji — may not need art)
These render as font characters, often as ticks/decoration:
★ (filled star — design-picker, practice, archives, quiz-wheel, board/tic-tac-toe/bingo/connect-four) ·
✓ ✗ ✕ (checks / crosses — kit, strategy-coach, cancellation, battleship, loose-match) ·
✿ (design-picker) · ♪ ♫ ✦ (music/sparkle in character.tsx) · ⭕ ⚫ ⚪ ⬜ (new-games-catalog shapes)

---

### Notes
- 🧥 appears twice (Hoodie + Raincoat) and 💗 twice (Pink color + Hearts pattern) — same glyph, two items.
- The closet already renders the **real vector Fin** wearing each outfit (not these emoji); the emoji here are the small grid *chips/icons*, the catalog tiles, and picture-word cards — those are what custom art would replace.
