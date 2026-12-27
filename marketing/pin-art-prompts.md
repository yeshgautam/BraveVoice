# BraveVoice — 100 Pin / Badge Art Prompts

## What I need back from you
- **100 PNG files**, one per badge, named exactly by the **key** in the table (e.g. `first.png`, `streak7.png`, `brave-voice.png`).
- **1024 × 1024**, **transparent background** (PNG alpha).
- Each file = **one complete hexagon gem badge**, centered, filling ~90% of the frame.
- **No text / no words / no letters** baked into the art (the app renders the label below each badge).
- Drop them all into `assets/images/pins/`. Then I wire `image: require('@/assets/images/pins/<key>.png')` into each pin, expand the catalog to 100 with earn rules, and update `PinBadge` to render the full badge image.

## How to generate consistently in ChatGPT
1. Paste the **MASTER STYLE PROMPT** once and generate badge #1.
2. For every next badge, say: *"Same exact style, palette, hexagon shape and framing as before. New badge — Emblem: `<emblem>`. Gem color: `<color>`."* (Referencing the previous image keeps the set consistent.)
3. Generate in small batches; download each as `<key>.png`.

---

## MASTER STYLE PROMPT (paste first)
> A single achievement badge icon for **BraveVoice**, a playful children's speech-therapy app whose mascot is **Fin** — a friendly round **navy-blue penguin** with big round black glasses, an orange beak, orange feet, and a white belly.
>
> **Shape:** a flat-top **hexagon "gem" badge** with a glossy colored gradient fill, a thick rounded **white border**, and a soft drop shadow.
> **Style:** flat vector, soft gradients, thick rounded shapes, a glossy top highlight, bold clean outlines — cheerful mobile-game / Duolingo-style achievement art.
> **Composition:** the hexagon badge centered, filling ~90% of the canvas, with one clear **emblem** in the middle.
> **Output:** 1024×1024, **fully transparent background** outside the hexagon, **no text, no numbers, no letters**. Keep lighting, thickness, and camera identical across every badge in the set.
>
> First badge — Emblem: **Fin the penguin waving happily**. Gem color: **teal**.

Gem colors to use (match the app palette): **teal, blue, green, mint, orange, yellow/gold, pink, purple.**

---

## The 100 badges

### First-time milestones
| # | key | label | color | emblem |
|--|--|--|--|--|
|1|`first`|First Word|teal|Fin the penguin waving happily|
|2|`first-game`|Game On|blue|a chunky game controller / joystick|
|3|`welcome`|Welcome Aboard|teal|an open door with a star + little penguin footprints|
|4|`first-star`|First Star|yellow|one big sparkling gold star|
|5|`first-strategy`|Smart Start|purple|a glowing lightbulb|
|6|`say-it`|Say It Loud|pink|a microphone with sound waves|
|7|`first-perfect`|Nailed It|green|a checkmark inside a starburst|
|8|`all-set`|All Set Up|blue|a profile / ID card|
|9|`homework-hero`|Homework Hero|orange|a notebook with a pencil|
|10|`one-week`|One Week In|purple|a calendar page with a star|

### Streaks
| # | key | label | color | emblem |
|--|--|--|--|--|
|11|`streak3`|3-Day Streak|orange|a single friendly flame|
|12|`streak7`|7-Day Streak|pink|a bigger flame|
|13|`streak14`|Two-Week Blaze|green|a flame wrapped in a laurel|
|14|`streak30`|30-Day Streak|purple|a large roaring flame|
|15|`streak60`|60-Day Streak|blue|twin flames|
|16|`streak100`|100-Day Streak|yellow|a crown made of flames|
|17|`weekend-warrior`|Weekend Warrior|orange|a flame beside a sun|
|18|`comeback`|Comeback Kid|teal|a flame shaped like an upward arrow|
|19|`early-bird`|Early Bird|yellow|a sunrise over hills with a little bird|
|20|`night-owl`|Night Owl|purple|a crescent moon with stars and an owl|

### Stars collected
| # | key | label | color | emblem |
|--|--|--|--|--|
|21|`stars10`|10 Stars|yellow|three gold stars clustered|
|22|`stars25`|25 Stars|yellow|a jar full of stars|
|23|`stars50`|50 Stars|orange|a shooting star with a trail|
|24|`stars100`|100 Stars|yellow|a little treasure pile of stars|
|25|`stars250`|250 Stars|purple|a constellation of connected stars|
|26|`stars500`|500 Stars|blue|a swirling galaxy of stars|
|27|`stars750`|750 Stars|pink|a star with a ribbon|
|28|`stars1000`|Star Collector|yellow|a golden star trophy|
|29|`stars2500`|Star Master|purple|a crown made of stars|
|30|`stars5000`|Star Legend|gold|a radiant supernova star|

### Games played
| # | key | label | color | emblem |
|--|--|--|--|--|
|31|`games5`|5 Games|blue|a stack of game cards|
|32|`games15`|15 Games|green|a shiny trophy|
|33|`games30`|30 Games|purple|a trophy with stars|
|34|`games50`|50 Games|orange|a game controller with a medal|
|35|`games75`|75 Games|teal|a die and a spinner|
|36|`games100`|Century Club|yellow|a golden trophy with a laurel|
|37|`games150`|Game Guru|pink|a joystick wearing a wizard hat|
|38|`games200`|Game Legend|purple|a flaming trophy|
|39|`all-games`|Completionist|blue|a checklist with all boxes checked|
|40|`game-champion`|Game Champion|yellow|a champion's cup with confetti|

### Words & practice
| # | key | label | color | emblem |
|--|--|--|--|--|
|41|`words10`|Word Starter|teal|a speech bubble with a star|
|42|`words50`|Chatterbox|pink|several overlapping speech bubbles|
|43|`words100`|Wordsmith|blue|a glowing open book|
|44|`words250`|Word Wizard|purple|an open book with a wizard hat|
|45|`words500`|Word Hero|orange|a speech bubble wearing a cape|
|46|`words1000`|Word Master|yellow|a golden speech-bubble trophy|
|47|`perfect10`|Perfect Ten|green|ten checkmarks arranged in a ring|
|48|`marathon`|Marathon|teal|running shoes with a star|
|49|`daily-star`|Daily Star|yellow|a gold coin stamped with a star|
|50|`smooth-talker`|Smooth Talker|teal|Fin winking confidently (close-up face)|

### Strategy mastery (bronze → silver → gold)
| # | key | label | color | emblem |
|--|--|--|--|--|
|51|`pro-easyOnset-bronze`|Easy Onset · Bronze|teal|a soft sunrise soundwave on a **bronze** medal|
|52|`pro-easyOnset-silver`|Easy Onset · Silver|teal|soft sunrise soundwave on a **silver** medal|
|53|`pro-easyOnset-gold`|Easy Onset · Gold|teal|soft sunrise soundwave on a **gold** medal|
|54|`pro-stretchy-bronze`|Stretchy Speech · Bronze|orange|a stretched rubber-band wave on a **bronze** medal|
|55|`pro-stretchy-silver`|Stretchy Speech · Silver|orange|stretched wave on a **silver** medal|
|56|`pro-stretchy-gold`|Stretchy Speech · Gold|orange|stretched wave on a **gold** medal|
|57|`pro-slow-bronze`|Slow Speech · Bronze|green|a turtle with a stopwatch on a **bronze** medal|
|58|`pro-slow-silver`|Slow Speech · Silver|green|turtle + stopwatch on a **silver** medal|
|59|`pro-slow-gold`|Slow Speech · Gold|green|turtle + stopwatch on a **gold** medal|
|60|`pro-light-bronze`|Light Contact · Bronze|pink|a feather touching gently on a **bronze** medal|
|61|`pro-light-silver`|Light Contact · Silver|pink|feather on a **silver** medal|
|62|`pro-light-gold`|Light Contact · Gold|pink|feather on a **gold** medal|
|63|`pro-cancel-bronze`|Easy Cancel · Bronze|purple|a smooth refresh/undo arrow on a **bronze** medal|
|64|`pro-cancel-silver`|Easy Cancel · Silver|purple|refresh arrow on a **silver** medal|
|65|`pro-cancel-gold`|Easy Cancel · Gold|purple|refresh arrow on a **gold** medal|

### Target sounds (speech phonemes)
| # | key | label | color | emblem |
|--|--|--|--|--|
|66|`sound-s`|Super S|blue|a friendly snake curled into an S shape|
|67|`sound-r`|Rockin' R|orange|a cute roaring lion head|
|68|`sound-l`|Lovely L|pink|a lollipop|
|69|`sound-th`|Thunder TH|purple|a little thundercloud with a bolt|
|70|`sound-sh`|Quiet SH|teal|a finger to lips doing "shh"|
|71|`sound-ch`|Choo-Choo CH|green|a cartoon train engine|
|72|`sound-k`|Kickin' K|orange|a kite in the sky|
|73|`sound-g`|Great G|green|a bunch of grapes|
|74|`sound-f`|Fluttering F|pink|a butterfly|
|75|`sound-b`|Bouncy B|blue|a bouncing ball with motion lines|
|76|`sound-p`|Poppin' P|yellow|a popcorn box / popping bubble|
|77|`sound-blends`|Blend Boss|purple|two puzzle pieces clicking together|

### Game-specific wins
| # | key | label | color | emblem |
|--|--|--|--|--|
|78|`bingo-win`|Bingo!|pink|a bingo card with a star dauber|
|79|`memory-master`|Memory Master|purple|two matching flip-cards|
|80|`puzzle-pro`|Puzzle Pro|blue|a single jigsaw piece|
|81|`maze-master`|Maze Master|green|a maze with a flag at the center|
|82|`race-winner`|Race Winner|orange|a checkered racing flag|
|83|`big-catch`|Big Catch|teal|a happy fish on a hook|
|84|`strike`|Strike!|blue|bowling pins with a ball|
|85|`bullseye`|Bullseye|pink|a dartboard with a dart in the center|
|86|`sweep-master`|Sweep Master|purple|a sparkling diamond/gem|
|87|`card-shark`|Card Shark|teal|a fan of playing cards (suits)|

### Seasonal & special
| # | key | label | color | emblem |
|--|--|--|--|--|
|88|`winter`|Winter Wonder|blue|a single pretty snowflake|
|89|`ice-master`|Ice Master|blue|a large crystalline snowflake|
|90|`holiday`|Holiday Cheer|green|a wrapped gift box with a bow|
|91|`new-year`|New Year Star|yellow|fireworks bursting around a star|
|92|`birthday`|Happy Birthday|pink|a birthday cupcake with a candle|
|93|`explorer`|Explorer|blue|snowy mountains with a flag on top|
|94|`sunny-day`|Sunny Day|orange|a smiling sun|
|95|`rainbow`|Rainbow Voice|purple|a rainbow arc with a star|

### Fin in costume (personality)
| # | key | label | color | emblem |
|--|--|--|--|--|
|96|`scientist`|Little Scientist|green|Fin in a lab coat holding a bubbling beaker|
|97|`athlete`|All-Star Athlete|orange|Fin in a sports jersey with a gold medal|
|98|`astronaut`|Space Explorer|purple|Fin wearing a space helmet|
|99|`superstar`|Superstar|yellow|Fin wearing a superhero cape, arms up|
|100|`brave-voice`|Brave Voice|gold|Fin wearing a gold crown, radiant / glowing (the top prize)|

---

### Notes on consistency
- Keep **Fin identical** on every Fin badge (navy body, round black glasses, orange beak/feet, white belly) — reference the earlier Fin art so he doesn't drift.
- Medals (51–65) should read bronze vs silver vs gold clearly while keeping the same emblem.
- If ChatGPT adds any text, regenerate — the app draws the labels.
