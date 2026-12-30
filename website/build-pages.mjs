/* Generates the static subpages from a shared chrome (header + footer).
   Run: node build-pages.mjs  — emits *.html next to it. Output is plain static
   HTML; this script is just to keep the nav/footer identical across pages. */
import { writeFileSync } from 'node:fs';

const NAV = [
  ['/how-it-works.html', 'How it works'],
  ['/games.html', 'Games'],
  ['/stuttering.html', 'Stuttering'],
  ['/about.html', 'About'],
  ['/parents.html', 'Parents'],
  ['/therapists.html', 'Therapists'],
  ['/contact.html', 'Contact'],
];

const footCols = [
  ['Product', [['/how-it-works.html', 'How it works'], ['/games.html', 'Games'], ['/stuttering.html', 'Stuttering'], ['/#worlds', 'Worlds']]],
  ['Company', [['/about.html', 'About'], ['/about.html#mission', 'Our mission'], ['/about.html#values', 'Our values']]],
  ['Resources', [['/parents.html', 'Parent center'], ['/therapists.html', 'Therapist center'], ['/resources.html', 'Learning library'], ['/resources.html#faq', 'FAQ']]],
  ['Stay close', [['/#newsletter', 'The Brave Letter'], ['/contact.html', 'Contact'], ['/resources.html#support', 'Support'], ['/privacy.html', 'Privacy'], ['/terms.html', 'Terms']]],
];

const head = (title, desc) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — BraveVoice</title>
  <meta name="description" content="${desc}" />
  <meta name="author" content="BraveVoice" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${title} — BraveVoice" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:image" content="https://bravevoice.app/assets/og-cover.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" href="/assets/favicon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;0,900;1,700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/styles.css" />
</head>
<body>`;

const header = `  <div class="bvp">
    <header class="bvp-head">
      <a class="bv-wordmark" href="/">Brave<b>Voice</b></a>
      <nav aria-label="Site">
        ${NAV.map(([h, l]) => `<a class="bvp-link" href="${h}">${l}</a>`).join('\n        ')}
        <span class="bvp-soon">Coming soon</span>
        <a class="bv-pill" href="/#newsletter">Join the waitlist</a>
      </nav>
    </header>`;

const hero = (title, intro) => `    <div class="bvp-hero"><h1>${title}</h1><p>${intro}</p></div>
    <main>`;

const footer = `    </main>
    <footer class="bv-footer" style="display:block">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:26px;padding-bottom:26px">
        <div>
          <p style="font-family:'Baloo 2';font-weight:800;font-size:20px;color:#24345F;margin:0">Brave<span style="color:#1A6FA8">Voice</span></p>
          <p style="margin-top:8px;line-height:1.5">A stuttering-practice app for children ages 4 to 12. Kids practice speaking by playing games.</p>
        </div>
        ${footCols.map(([t, links]) => `<div>
          <p style="font-weight:900;color:#24345F;margin:0 0 10px;font-size:13px;letter-spacing:0.12em;text-transform:uppercase">${t}</p>
          <div class="bv-footlinks" style="flex-direction:column;gap:8px;display:flex">
            ${links.map(([h, l]) => `<a href="${h}">${l}</a>`).join('\n            ')}
          </div>
        </div>`).join('\n        ')}
      </div>
      <p style="margin:0;text-align:center">BraveVoice 2026. Made with love for brave voices everywhere.</p>
    </footer>
  </div>
  <script src="/js/main.js" defer></script>`;

const page = (file, title, intro, metaDesc, body, extraScript = '') => {
  const html = head(title, metaDesc) + '\n' + header + '\n' + hero(title, intro) + '\n' + body + '\n' + footer + (extraScript ? '\n' + extraScript : '') + '\n</body>\n</html>\n';
  writeFileSync(new URL('./' + file, import.meta.url), html);
  console.log('wrote', file);
};

/* ---------- how-it-works ---------- */
page('how-it-works.html', 'How BraveVoice works',
  'BraveVoice is a stuttering-practice app for children ages 4 to 12. The child speaks to control a game, and the app analyzes their speech on the device, responding with encouragement instead of a correction.',
  'How BraveVoice works: hold the button, say the word, and the game responds. A stuttering-practice app for children ages 4 to 12.',
  `      <section class="bv-section">
        <div class="bv-steps">
          <div class="bv-step"><div class="big">🎤</div><h3>1. Hold the mic</h3><p>The microphone is active only while the on-screen button is held. Release it and listening stops.</p></div>
          <div class="bv-step"><div class="big">🗣️</div><h3>2. Say the word</h3><p>Every attempt counts, however it comes out. The app analyzes the speech and never marks it wrong.</p></div>
          <div class="bv-step"><div class="big">✨</div><h3>3. The game responds</h3><p>Saying the target word is what moves each game forward; the game reacts directly to what the child says.</p></div>
        </div>
      </section>
      <section class="bv-section">
        <p class="bv-eyebrow">Two age modes</p>
        <h2 class="bv-h2">Ages 4 to 7 and 8 to 12</h2>
        <div class="bv-cols">
          <div class="bv-col"><h3>Ages 4 to 7</h3><ul><li>Single-word targets and a slower pace.</li><li>Simple, encouraging games guided by Fin.</li><li>Activities a pre-reader can do without help.</li></ul></div>
          <div class="bv-col"><h3>Ages 8 to 12</h3><ul><li>More involved games with added challenge.</li><li>Phrases, sentences and connected speech tiers.</li><li>Badges and rewards to work toward.</li></ul></div>
        </div>
      </section>
      <section class="bv-section">
        <p class="bv-eyebrow">Under the hood</p>
        <h2 class="bv-h2">It listens like a speech therapist</h2>
        <p class="bv-lead">On-device speech analysis detects repetitions, stretched sounds and silent blocks while a child plays. Nothing is marked wrong. Smooth, easy speech earns bonus stars, and difficult moments earn a cue from Fin using the child's active strategy.</p>
        <div class="bv-cols" style="margin-top:28px">
          <div class="bv-col"><h3>The five strategies</h3><ul>
            <li>Easy Onset: start with a gentle breath.</li>
            <li>Light Contact: soft lips, light touch.</li>
            <li>Slow Speech: speak slowly, without rushing.</li>
            <li>Stretchy Speech: stretch the sounds out, long and smooth.</li>
            <li>Cancellation: finish the word, pause, then say it again smoothly.</li>
          </ul></div>
          <div class="bv-col"><h3>Privacy, always</h3><ul>
            <li>All analysis happens on the iPad, in the moment.</li>
            <li>No audio is stored. No audio leaves the device.</li>
            <li>No ads, no tracking, no child data sold. Ever.</li>
          </ul></div>
        </div>
      </section>`);

/* ---------- games ---------- */
const GAMES = [
  ['Butterfly Garden', 'Creative', '4 to 12', '/assets/shots/butterfly.jpg', 'Feed the caterpillar with your words, wake the cocoon, then fly your butterfly from flower to flower.'],
  ['Deep Sea Dive', 'Arctic adventures', '8 to 12', '/assets/shots/deepsea.jpg', 'Every word you say sends Fin deeper past the coral toward hidden treasure.'],
  ['Monster Hatch', 'Creative', '4 to 12', '/assets/shots/monster.jpg', 'Each word you say cracks the egg a little more until the monster hatches.'],
  ['Tic-Tac-Toe', 'Classic', '4 to 12', '/assets/worlds/garden.jpg', 'Say the word on a square to claim it. Three in a line wins.'],
  ['Four-in-a-Line', 'Classic', '8 to 12', '/assets/worlds/garden.jpg', 'Say a word to drop your chip. Four in a line first.'],
  ['Memory Match', 'Classic', '4 to 12', '/assets/worlds/garden.jpg', 'Say the word on a card to flip it. Make the most matches.'],
  ['Bingo', 'Classic', '4 to 12', '/assets/worlds/garden.jpg', 'Find the word Fin calls, say it, and stamp it.'],
  ['Feed Fin', 'Creative', '4 to 7', '/assets/worlds/garden.jpg', 'Say the word on each snack to feed Fin and make him grow.'],
  ['Animal Race', 'Classic', '4 to 12', '/assets/worlds/garden.jpg', 'Each word you say moves your animal closer to the finish line.'],
  ['Find the Penguin', 'Classic', '4 to 7', '/assets/worlds/garden.jpg', 'Say the word on a hiding spot to search it for the hidden penguin.'],
  ['Magic Word', 'Words and letters', '8 to 12', '/assets/worlds/magic.jpg', 'Say words and sentences out loud to cast the spells in a wizard world.'],
  ['Word Scramble', 'Words and letters', '8 to 12', '/assets/worlds/magic.jpg', 'Unscramble the beach-washed letters, then say the word to lock it in.'],
  ['Sweets Creator', 'Creative', '4 to 12', '/assets/worlds/sweets.jpg', 'Say the ingredients out loud to mix and make your own sweets.'],
  ['Aurora Quest', 'Arctic adventures', '8 to 12', '/assets/worlds/aurora.jpg', 'Use gentle, easy word-starts to light up the night sky.'],
  ['Penguin Kart Grand Prix', 'Arctic adventures', '8 to 12', '/assets/worlds/kart.jpg', 'Say words to power your kart and race to the finish line.'],
  ['Snowboard Summit', 'Arctic adventures', '8 to 12', '/assets/worlds/aurora.jpg', 'Say a word at each gate to carve down the mountain.'],
  ['Glacier Golf', 'Arctic adventures', '8 to 12', '/assets/worlds/kart.jpg', 'An ice golf course where each putt is powered by a spoken word.'],
  ['Quiz Show', 'Words and letters', '8 to 12', '/assets/worlds/magic.jpg', 'Step into the spotlight and answer out loud to win the round.'],
];
const CATS = ['All', 'Classic', 'Arctic adventures', 'Creative', 'Words and letters'];
const esc = (s) => s.replace(/"/g, '&quot;');
const gamesBody = `      <section class="bv-section">
        <div class="bvp-filter" role="tablist" aria-label="Game category">
          ${CATS.map((c, i) => `<button type="button" data-filter="${esc(c)}"${i === 0 ? ' class="on"' : ''}>${c}</button>`).join('\n          ')}
        </div>
        <div class="bvp-gamegrid">
          ${GAMES.map(([n, cat, ages, img, blurb]) => `<article class="bvp-game" data-cat="${esc(cat)}">
            <img src="${img}" alt="${esc(n)}" loading="lazy" />
            <div class="inner"><h3>${n}</h3><p>${blurb}</p>
              <div class="bvp-tags"><span class="bvp-tag">${cat}</span><span class="bvp-tag">Ages ${ages}</span><span class="bvp-tag">Hold-to-talk</span></div>
            </div>
          </article>`).join('\n          ')}
        </div>
        <p style="text-align:center;margin-top:30px"><span class="bvp-note">Plus 29 more inside the app, with new games added often.</span></p>
      </section>`;
const gamesScript = `  <script>
    (function () {
      var tabs = document.querySelectorAll('.bvp-filter button');
      var cards = document.querySelectorAll('.bvp-game');
      tabs.forEach(function (t) {
        t.addEventListener('click', function () {
          tabs.forEach(function (x) { x.classList.remove('on'); });
          t.classList.add('on');
          var f = t.getAttribute('data-filter');
          cards.forEach(function (c) {
            c.style.display = (f === 'All' || c.getAttribute('data-cat') === f) ? '' : 'none';
          });
        });
      });
    })();
  </script>`;
page('games.html', '47 voice-powered games',
  'Every game is controlled entirely by the child\'s voice. Saying the target word is what makes each game move forward.',
  '47 voice-powered games for kids who stutter — from quiet classics to arctic adventures. Every game is steered by the child\'s voice.',
  gamesBody, gamesScript);

/* ---------- about ---------- */
page('about.html', 'Every child deserves to be heard',
  'BraveVoice turns speech practice into play, so the bravest part of a child\'s week can become the most fun part.',
  'Why we built BraveVoice: turning stuttering practice into games children ask for, built around real speech-therapy strategies.',
  `      <section class="bv-section" id="story">
        <div class="bv-about">
          <div class="bv-about-fin"><img src="/assets/art/fin-real.png" alt="Fin the penguin" loading="lazy" /></div>
          <div>
            <p class="bv-eyebrow">Our story</p>
            <h2 class="bv-h2">Why we started</h2>
            <p class="bvp-body">About one in twenty children goes through a period of stuttering. For many, the hardest part is not the speech itself. It is the practice: flashcards that stare, timers that tick, grown-ups who lean in a little too hopefully.</p>
            <p class="bvp-body">BraveVoice began with a simple question. What if saying a word out loud made something wonderful happen? An egg cracks. A kart takes off. A butterfly hatches. When a voice becomes a game controller, practice stops feeling like a test.</p>
          </div>
        </div>
      </section>
      <section class="bv-section" id="mission">
        <p class="bv-eyebrow">Mission and vision</p>
        <h2 class="bv-h2">Your voice is your superpower</h2>
        <div class="bv-cols">
          <div class="bv-col"><h3>Our mission</h3><ul><li>Make speech practice something children ask for, not something they endure.</li><li>Support the methods speech-language pathologists already use.</li><li>Protect every child's privacy as a founding principle, not a feature.</li></ul></div>
          <div class="bv-col"><h3>Our vision</h3><ul><li>A world where no child dreads the sound of their own voice.</li><li>Practice that travels home from the therapy room and keeps going all week.</li><li>Games so good that fluency practice feels like play time.</li></ul></div>
        </div>
      </section>
      <section class="bv-section" id="values">
        <p class="bv-eyebrow">What makes us different</p>
        <h2 class="bv-h2">Our values</h2>
        <div class="bv-cols">
          <div class="bv-col"><h3>Kindness is the mechanic</h3><ul><li>Stutters are never failures. The app senses repetitions, stretches and blocks, and answers with warmth.</li><li>Children only ever hear almost and again. Never wrong.</li></ul></div>
          <div class="bv-col"><h3>Private by design</h3><ul><li>Speech analysis happens on the device, in the moment.</li><li>No audio recordings are stored or uploaded. Ever.</li></ul></div>
          <div class="bv-col"><h3>Therapy first</h3><ul><li>Built around five real strategies: Easy Onset, Light Contact, Slow Speech, Stretchy Speech and Cancellation.</li><li>A companion to speech-language pathologists, never a replacement.</li></ul></div>
        </div>
      </section>`);

/* ---------- parents ---------- */
page('parents.html', 'The Parent Center',
  'Everything you need to understand BraveVoice, set it up, and support a brave voice at home.',
  'Parent guide to BraveVoice: getting started, supporting practice at home, and how your child\'s privacy is protected.',
  `      <section class="bv-section">
        <div class="bv-cols">
          <div class="bv-col"><h3>Getting started</h3><ul>
            <li>BraveVoice runs on iPad and iPhone, made for ages 4 to 12.</li>
            <li>Choose an age mode (4 to 7 or 8 to 12) at setup.</li>
            <li>If your child sees a speech-language pathologist, enter their class code to connect practice to therapy.</li>
            <li>Ten minutes a day is plenty. Consistency beats long, occasional sessions.</li>
          </ul></div>
          <div class="bv-col"><h3>Supporting at home</h3><ul>
            <li>Let your child hold the mic themselves. Control builds courage.</li>
            <li>Celebrate brave tries, not fluent ones. The app does the same.</li>
            <li>Resist finishing their sentences, in the game and outside it.</li>
            <li>Ask which world they visited today. Let them show off badges.</li>
          </ul></div>
          <div class="bv-col"><h3>Privacy and safety</h3><ul>
            <li>All speech analysis happens on the device, in the moment.</li>
            <li>No audio is recorded, stored or uploaded. Ever.</li>
            <li>No ads, no social features, no strangers. Just the games.</li>
            <li>This website never collects your child's voice.</li>
          </ul></div>
        </div>
      </section>
      <section class="bv-section">
        <p class="bv-eyebrow">On the roadmap</p>
        <h2 class="bv-h2">The parent portal</h2>
        <p class="bv-lead">A secure portal is planned with child profiles, practice summaries, achievements and parent-controlled settings. It is not available yet, and we will never show you fake progress data in the meantime.</p>
        <p style="margin-top:18px"><span class="bvp-soon">Planned</span></p>
      </section>`);

/* ---------- therapists ---------- */
page('therapists.html', 'For speech-language pathologists',
  'BraveVoice is the homework your clients will beg for. You stay the guide; the games do the drilling.',
  'BraveVoice for SLPs: set strategies and tiers per child, class codes for a caseload, and on-device event tracking.',
  `      <section class="bv-section">
        <div class="bv-cols">
          <div class="bv-col"><h3>Clinical approach</h3><ul>
            <li>Built around Easy Onset, Light Contact, Slow Speech, Stretchy Speech and Cancellation.</li>
            <li>You set the active strategy and difficulty tier per child, from single words to connected speech.</li>
            <li>Fin models the active strategy inside every game, so your cue travels home.</li>
          </ul></div>
          <div class="bv-col"><h3>What the engine senses</h3><ul>
            <li>On-device analysis flags repetitions, prolongations and blocks with severity, in the moment.</li>
            <li>Session stats count events without ever marking a child wrong.</li>
            <li>Game results are practice signals, not clinical diagnoses.</li>
          </ul></div>
          <div class="bv-col"><h3>Class codes</h3><ul>
            <li>Create a class code and share it with families.</li>
            <li>Everyone who joins appears in your group, so a whole caseload practices together as one simple group.</li>
            <li>Works for schools, clinics and private practice alike.</li>
          </ul></div>
        </div>
      </section>
      <section class="bv-section">
        <p class="bv-eyebrow">On the roadmap</p>
        <h2 class="bv-h2">The therapist portal</h2>
        <p class="bv-lead">A secure professional portal is planned: parent-approved child invitations, activity assignment, individualized practice settings, practice summaries and exportable reports. We are building it with practicing SLPs, and we would love your voice in the room.</p>
        <p style="margin-top:18px"><span class="bvp-soon">Planned</span></p>
      </section>`);

/* ---------- stuttering ---------- */
page('stuttering.html', 'Built specifically for stuttering',
  'BraveVoice does one thing: it helps children who stutter practice speaking, through games. It is not a general speech app. Every part of it is designed around how stuttering is actually treated.',
  'BraveVoice is built specifically for stuttering: it senses repetitions, prolongations and blocks on-device and responds with the child\'s active strategy.',
  `      <section class="bv-section">
        <div class="bvp-area bvp-area--solid">
          <h2 class="hue-blue">What stuttering looks like</h2>
          <p>Stuttering can show up as repetitions (b-b-ball), prolongations (ssssun) and silent blocks, where a word gets stuck before it comes out. BraveVoice detects these moments on the device, as the child speaks, and responds with the child's active strategy instead of a correction. Fluency is never the score.</p>
        </div>
        <div class="bvp-area bvp-area--solid">
          <h2 class="hue-blue">How the app helps</h2>
          <ul>
            <li>Five stuttering strategies, modeled by Fin the penguin inside every game: Easy Onset, Light Contact, Slow Speech, Stretchy Speech and Cancellation.</li>
            <li>Difficulty tiers that grow from single words up to full, connected speech.</li>
            <li>Smooth, easy speech earns stars. Difficult moments earn encouragement, never a red mark.</li>
            <li>A speech-language pathologist sets the active strategy and difficulty tier for each child.</li>
          </ul>
        </div>
        <p style="text-align:center"><span class="bvp-note">BraveVoice supports individualized therapy from a speech-language pathologist. It does not replace it.</span></p>
      </section>`);

/* ---------- resources ---------- */
const GLOSSARY = [
  ['Repetition', 'A sound or syllable said more than once while getting a word out, like b-b-ball.'],
  ['Prolongation', 'A sound stretched longer than intended, like ssssun.'],
  ['Block', 'A silent pause where a word gets stuck before it comes out.'],
  ['Easy Onset', 'Starting a word with a soft, gentle breath so the voice glides in.'],
  ['Light Contact', 'Letting lips and tongue touch softly instead of pressing hard.'],
  ['Stretchy Speech', 'Stretching sounds long and smooth to keep the voice moving.'],
  ['Cancellation', 'Finishing a bumpy word, pausing, then saying it again smoothly.'],
  ['Connected speech', 'Whole sentences and conversation, the top difficulty tier.'],
];
page('resources.html', 'The Learning Library',
  'Plain-language guides, a speech glossary and answers to the questions families ask most.',
  'A plain-language stuttering glossary, FAQ, support and privacy details for BraveVoice families.',
  `      <section class="bv-section">
        <p class="bv-eyebrow">Glossary</p>
        <h2 class="bv-h2">Speech words, explained kindly</h2>
        <div class="bv-cols">
          ${GLOSSARY.map(([t, d]) => `<div class="bv-col" style="padding:18px 22px"><h3 style="font-size:20px">${t}</h3><ul><li>${d}</li></ul></div>`).join('\n          ')}
        </div>
      </section>
      <section class="bv-section" id="faq">
        <p class="bv-eyebrow">Questions</p>
        <h2 class="bv-h2">Asked and answered</h2>
        <div class="bv-faq">
          <details><summary>Is BraveVoice a replacement for speech therapy?</summary><p>No. BraveVoice is a practice companion. It makes the drilling between sessions feel like play while the therapist stays the guide.</p></details>
          <details><summary>Is my child's voice recorded or uploaded?</summary><p>No. All speech analysis happens on the device, in the moment. No audio is stored and none leaves the iPad.</p></details>
          <details><summary>What devices does it run on?</summary><p>BraveVoice is built for iPad first and also runs on iPhone. A quiet room and a held mic button are all it needs.</p></details>
          <details><summary>What if my child refuses to talk some days?</summary><p>That is okay, and the app never punishes silence. There is no pressure. Even watching Fin cheer for one brave word is a win.</p></details>
        </div>
      </section>
      <section class="bv-section" id="support">
        <p class="bv-eyebrow">Support</p>
        <h2 class="bv-h2">We are easy to reach</h2>
        <p class="bv-lead">Mic trouble, setup questions, class codes, anything at all: write to us and a human answers. For product news, join The Brave Letter on the home page.</p>
        <p style="margin-top:20px"><a class="bv-pill" href="mailto:supportbravevoice@gmail.com">Email support</a></p>
      </section>
      <section class="bv-section" id="privacy">
        <p class="bv-eyebrow">Privacy</p>
        <h2 class="bv-h2">Private by design</h2>
        <div class="bv-cols">
          <div class="bv-col"><h3>In the app</h3><ul><li>Speech analysis runs on the device. No audio recordings are stored or uploaded.</li><li>Data collection is minimized by design, and child data is never used for advertising.</li></ul></div>
          <div class="bv-col"><h3>On this website</h3><ul><li>The newsletter stores only the email you give us, and you can unsubscribe anytime.</li><li>No children's voice recordings are collected here, full stop.</li></ul></div>
        </div>
        <p style="margin-top:18px"><span class="bvp-note">Full formal policies are in legal review and will be published here.</span></p>
      </section>`);

/* ---------- privacy ---------- */
page('privacy.html', 'Privacy Policy',
  'How BraveVoice handles your family’s information. In short: a child’s voice is analyzed on the device and never recorded or uploaded, and we never sell data or show ads.',
  'BraveVoice privacy policy: on-device voice analysis (no recordings), the limited account and practice data we store, children’s privacy (COPPA), and how to delete your data.',
  `      <section class="bv-section">
        <p class="bvp-note">Last updated: November 2026</p>
        <h2 class="bv-h2">The short version</h2>
        <p class="bv-lead">BraveVoice is a stuttering-practice app for children ages 4 to 12. A child’s speech is analyzed on the device, in the moment — no audio is ever recorded, stored, or uploaded. We store only the small amount of account and practice information needed for a therapist or parent to follow a child’s progress. We do not sell data, we do not show ads, and we do not use third-party advertising or tracking.</p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Information we collect</h2>
        <div class="bv-cols">
          <div class="bv-col"><h3>Your child’s voice</h3><ul><li>Speech is analyzed on the device while the mic button is held.</li><li>No audio recording is created, saved, or transmitted — none ever leaves the iPad.</li><li>We do not store transcripts of what a child says.</li></ul></div>
          <div class="bv-col"><h3>Account information</h3><ul><li>For therapists and parents: a username, a display name, and a password (stored only as a secure hash). We do not require a personal email to use the app.</li><li>A therapist is assigned a class code; a student is given a sign-in code.</li></ul></div>
          <div class="bv-col"><h3>Practice information</h3><ul><li>A student’s first name or nickname (entered by the adult who sets up the account).</li><li>Practice results only: stars, a fluency score, counts of disfluency types, which game and strategy were practiced, and assigned homework. No audio, no transcripts.</li></ul></div>
          <div class="bv-col"><h3>This website</h3><ul><li>If you join The Brave Letter, we store the email address you give us and nothing more. You can unsubscribe anytime.</li><li>We do not collect children’s information on this website.</li></ul></div>
        </div>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">How we use information</h2>
        <p class="bv-lead">We use the limited information above only to run the service: to sign you in, to let a therapist or parent see a child’s practice progress and assign homework, and to keep the app working and secure. We do not use it for advertising, and we do not sell or rent it to anyone.</p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Children’s privacy (COPPA)</h2>
        <p class="bv-lead">BraveVoice is intended to be set up and supervised by an adult — a parent or a licensed speech-language therapist. That adult creates the child’s account and provides the only child information we store (a first name or nickname and practice results). Children do not enter personal details, and the app has no open chat, no social features, no in-app purchases, and no advertising. A parent or therapist can review or delete a child’s information at any time, or contact us at <a href="mailto:supportbravevoice@gmail.com">supportbravevoice@gmail.com</a>.</p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Who we share it with</h2>
        <p class="bv-lead">We use Supabase as our hosting and database provider to store account and practice data securely on our behalf; they process it only to provide that service. A child’s practice results are visible to the therapist and the linked parent — and to no one else. We never sell personal information. We may disclose information only if required by law.</p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Keeping it, and your choices</h2>
        <div class="bv-cols">
          <div class="bv-col"><h3>Deleting your data</h3><ul><li>You can delete your account from inside the app: Settings → Delete account. This permanently removes your account; a therapist’s students and their practice data are removed with it.</li><li>Prefer us to do it? Email <a href="mailto:supportbravevoice@gmail.com">supportbravevoice@gmail.com</a>.</li></ul></div>
          <div class="bv-col"><h3>Security</h3><ul><li>Data is protected in transit and at rest, and access is scoped so each account only sees its own people.</li><li>Passwords are stored only as secure hashes, never in plain text.</li></ul></div>
        </div>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Changes & contact</h2>
        <p class="bv-lead">If we change this policy we’ll update the date above and post the new version here. Questions about privacy? We’re a short email away: <a class="bv-pill" href="mailto:supportbravevoice@gmail.com">supportbravevoice@gmail.com</a></p>
      </section>`);

/* ---------- terms ---------- */
page('terms.html', 'Terms of Service',
  'The simple terms for using BraveVoice. It is a practice companion for children who stutter — not a medical device and not a replacement for speech therapy.',
  'BraveVoice terms of service: what the app is (and isn’t), who may use it, acceptable use, and the usual disclaimers.',
  `      <section class="bv-section">
        <p class="bvp-note">Last updated: November 2026</p>
        <h2 class="bv-h2">Using BraveVoice</h2>
        <p class="bv-lead">By using BraveVoice you agree to these terms. BraveVoice is a stuttering-practice app for children ages 4 to 12 — a companion for practicing speech through games. It is set up and supervised by an adult (a parent or a licensed speech-language therapist).</p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Not medical advice</h2>
        <p class="bv-lead">BraveVoice is an educational practice tool. It is not a medical device, not a diagnosis, and not a replacement for professional speech-language therapy. Decisions about a child’s care should be made with a qualified clinician.</p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Accounts & acceptable use</h2>
        <div class="bv-cols">
          <div class="bv-col"><h3>Accounts</h3><ul><li>Adults create and are responsible for accounts and for any child accounts they set up.</li><li>Keep your sign-in details and class/student codes reasonably private.</li></ul></div>
          <div class="bv-col"><h3>Please don’t</h3><ul><li>Misuse the service, attempt to break its security, or use it to collect others’ information.</li><li>Use BraveVoice in any way that is unlawful or that could harm a child.</li></ul></div>
        </div>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Your data</h2>
        <p class="bv-lead">How we handle information is described in our <a href="/privacy.html">Privacy Policy</a>. You can delete your account and associated data from inside the app at any time (Settings → Delete account).</p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Disclaimers & liability</h2>
        <p class="bv-lead">BraveVoice is provided “as is,” without warranties of any kind. To the fullest extent permitted by law, BraveVoice and its makers are not liable for any indirect or incidental damages arising from use of the app. Some jurisdictions don’t allow certain limitations, so some of these may not apply to you.</p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">Changes & contact</h2>
        <p class="bv-lead">We may update these terms; the date above shows the latest version. Continued use after a change means you accept it. Questions? <a class="bv-pill" href="mailto:supportbravevoice@gmail.com">supportbravevoice@gmail.com</a></p>
      </section>`);

/* ---------- contact ---------- */
page('contact.html', 'Contact us',
  'Questions, setup help, or feedback? A real person reads every message. Email the BraveVoice team and we’ll get back to you.',
  'Contact BraveVoice: email our team for setup help, class codes, mic trouble, privacy questions, or anything else.',
  `      <section class="bv-section">
        <p class="bv-eyebrow">Get in touch</p>
        <h2 class="bv-h2">We’re a short email away</h2>
        <p class="bv-lead">Whether you’re a parent setting things up, a speech-language therapist with a class, or just curious — write to us and a real person answers. Mic trouble, class codes, privacy, feedback: all of it is welcome.</p>
        <p style="margin-top:22px"><a class="bv-pill" href="mailto:supportbravevoice@gmail.com">supportbravevoice@gmail.com</a></p>
      </section>
      <section class="bv-section">
        <h2 class="bv-h2">How we can help</h2>
        <div class="bv-cols">
          <div class="bv-col"><h3>Parents</h3><ul><li>Setting up a child’s account, nicknames and login codes.</li><li>Understanding progress, pins and homework.</li></ul></div>
          <div class="bv-col"><h3>Therapists</h3><ul><li>Class codes, adding students, and assigning practice.</li><li>Reading fluency scores and strategy reports.</li></ul></div>
          <div class="bv-col"><h3>Tech &amp; accounts</h3><ul><li>Microphone or sign-in trouble on iPad or iPhone.</li><li>Deleting an account or data (also in Settings → Delete account).</li></ul></div>
          <div class="bv-col"><h3>Privacy</h3><ul><li>Questions about on-device speech analysis and what we store.</li><li>See our <a href="/privacy.html">Privacy Policy</a> for the full details.</li></ul></div>
        </div>
      </section>
      <section class="bv-section">
        <p class="bv-lead">For product news — a new game world and a strategy tip each month — join <a href="/#newsletter">The Brave Letter</a>.</p>
      </section>`);

console.log('done');
