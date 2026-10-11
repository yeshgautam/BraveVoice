// Character art as plain data (no React) — flat, Duolingo-style vectors with no outlines: a base
// color, a darker shade side and a light gloss. All three characters share one 395×446 art box and
// one rig layout so every animation works on every character:
//   arms     — one limb shape drawn hanging straight down from (0,0); placed at each shoulder and
//              rotated by the rig (the right arm is mirrored)
//   body     — everything that doesn't move on its own (behind the eyes)
//   eyes     — dark ovals that look around, blink, squint and close happily
//   glasses  — rims + lens shine, above the eyes
//   mouth    — opens/closes from its top edge (lip-sync + expressions)
//   face     — drawn over the mouth (beak / nose / upper lip)

export type Shape = { d: string; fill: string; opacity?: number };
export type Ellipse = { cx: number; cy: number; rx: number; ry: number; fill: string };
export type CharacterKind = 'fin' | 'turtle' | 'bear';

export type CharacterArt = {
  name: string;
  /** Limb hanging down from the shoulder, in limb-local coordinates (0,0 = shoulder). */
  arm: Shape[];
  /** Screen-left shoulder; the right shoulder mirrors it around x = 195.5. */
  shoulder: { x: number; y: number };
  /** Resting arm angle, degrees outward from straight down. */
  armRest: number;
  body: Shape[];
  bodyEllipses: Ellipse[];
  eyes: { l: { x: number; y: number }; r: { x: number; y: number }; rx: number; ry: number; color: string };
  glasses: { color: string; r: number; bridge: string; temples: string[] };
  mouthTop: { x: number; y: number };
  mouth: Shape[];
  face: Shape[];
  faceEllipses?: Ellipse[];
  /** Default clothes, drawn over the body/arms; swapped out when the character wears a tee. */
  outfit?: { body: Shape[]; arm: Shape[] };
};

export const ART_W = 395;
export const ART_H = 446;
export const MIRROR_X = 390; // right shoulder x = MIRROR_X - left.x

const EYE = '#2B2D42';
const MOUTH = '#C2364A';
const TONGUE = '#FF7A8A';
const CHEEK = '#FFB3BE';
// Fin's suit
const SUIT = '#2F3B63';
const SUIT_DARK = '#232D4D';
const SUIT_LIGHT = '#3A4878';

/* ------------------------------------------------------------------ */
/* Fin the penguin                                                      */
/* ------------------------------------------------------------------ */

const FIN: CharacterArt = {
  name: 'Fin the penguin',
  arm: [
    {
      d: 'M-15 0 A15 15 0 0 1 15 0 C29 40 27 102 10 136 C5 146 -5 146 -10 136 C-27 102 -29 40 -15 0 Z',
      fill: '#6E7FA6',
    },
  ],
  shoulder: { x: 86, y: 226 },
  armRest: 30,
  body: [
    {
      d: 'M84 412 C86 396 106 390 128 392 C150 394 162 402 160 414 C160 428 140 432 120 430 C100 430 82 426 84 412 Z',
      fill: '#FF9F1C',
    },
    {
      d: 'M232 414 C230 402 242 394 264 392 C286 390 306 396 308 412 C310 426 292 430 272 430 C252 432 232 428 232 414 Z',
      fill: '#FF9F1C',
    },
    { d: 'M90 420 C110 428 140 428 158 420 C154 430 136 432 120 431 C104 431 92 428 90 420 Z', fill: '#E8850A' },
    { d: 'M234 420 C252 428 282 428 302 420 C298 430 286 431 272 431 C256 432 240 430 234 420 Z', fill: '#E8850A' },
    {
      d: 'M195 6 C268 6 318 52 320 120 C322 160 316 186 312 196 C324 240 334 290 337 330 C340 384 300 414 195 414 C92 414 50 384 52 330 C54 290 62 240 76 198 C64 176 58 150 60 120 C62 52 122 6 195 6 Z',
      fill: '#8191B6',
    },
    {
      d: 'M300 60 C318 84 322 112 320 140 C318 172 312 190 312 198 C326 244 336 292 337 332 C338 372 312 400 260 410 C296 384 312 350 306 300 C300 250 286 212 292 182 C300 142 306 100 300 60 Z',
      fill: '#6E7FA6',
    },
    { d: 'M120 30 C150 14 196 10 228 18 C190 22 150 36 126 58 C112 70 104 56 120 30 Z', fill: '#97A6C8' },
    {
      d: 'M195 104 C182 72 160 58 136 58 C98 58 76 98 76 148 C76 182 92 206 118 214 C90 244 78 282 78 322 C78 372 122 402 195 402 C270 402 312 372 312 322 C312 282 300 244 272 214 C298 206 314 182 314 148 C314 98 292 58 254 58 C230 58 208 72 195 104 Z',
      fill: '#FFFFFF',
    },
    {
      d: 'M88 330 C96 370 136 394 195 396 C254 394 296 370 304 330 C304 374 262 402 195 402 C128 402 86 374 88 330 Z',
      fill: '#E6EBF4',
    },
  ],
  bodyEllipses: [
    { cx: 112, cy: 166, rx: 21, ry: 12, fill: CHEEK },
    { cx: 278, cy: 165, rx: 21, ry: 12, fill: CHEEK },
  ],
  eyes: { l: { x: 136, y: 124 }, r: { x: 256, y: 122 }, rx: 18, ry: 22, color: EYE },
  glasses: {
    color: '#3B4363',
    r: 47,
    bridge: 'M181 126 C188 114 204 114 210 124',
    temples: ['M88 118 L64 110', 'M304 116 L322 108'],
  },
  mouthTop: { x: 195, y: 152 },
  mouth: [
    { d: 'M172 152 L218 152 C214 170 206 184 195 192 C184 184 176 170 172 152 Z', fill: MOUTH },
    { d: 'M181 174 C188 167 202 167 209 174 C206 183 201 188 195 189 C189 188 184 183 181 174 Z', fill: TONGUE },
  ],
  face: [
    { d: 'M168 146 C176 132 214 132 222 146 C214 156 204 160 195 160 C186 160 176 156 168 146 Z', fill: '#FFB020' },
    { d: 'M180 140 C188 134 202 134 210 140 C202 143 188 143 180 140 Z', fill: '#FFD166' },
  ],
  // Fin's suit
  outfit: {
    body: [
      // suit jacket, open in a V over the white shirt-front
      {
        d: 'M74 214 C102 206 130 208 152 214 L195 330 L238 214 C260 208 288 206 316 214 C328 250 336 292 337 330 C340 384 300 414 195 414 C92 414 50 384 52 330 C54 292 62 250 74 214 Z',
        fill: SUIT,
      },
      {
        d: 'M296 222 C306 222 312 218 316 214 C328 250 336 292 337 330 C340 384 300 414 195 414 C268 400 312 370 312 322 C312 286 304 252 296 222 Z',
        fill: SUIT_DARK,
      },
      // lapels
      { d: 'M152 214 L195 330 L148 272 L130 258 L142 242 L128 224 C136 218 144 215 152 214 Z', fill: SUIT_DARK },
      { d: 'M238 214 L195 330 L242 272 L260 258 L248 242 L262 224 C254 218 246 215 238 214 Z', fill: SUIT_DARK },
      // shirt collar
      { d: 'M152 212 L184 214 L174 240 Z', fill: '#E6EBF4' },
      { d: 'M238 212 L206 214 L216 240 Z', fill: '#E6EBF4' },
      // tie
      { d: 'M186 232 L204 232 L213 296 L195 316 L177 296 Z', fill: '#E5484D' },
      { d: 'M195 232 L204 232 L213 296 L195 316 Z', fill: '#C9353A', opacity: 0.55 },
      { d: 'M182 212 L208 212 L203 234 L187 234 Z', fill: '#C9353A' },
      // buttons + pocket square
      { d: 'M195 346 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0', fill: SUIT_DARK },
      { d: 'M195 372 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0', fill: SUIT_DARK },
      { d: 'M250 290 L290 286 L290 296 L250 300 Z', fill: SUIT_DARK },
      { d: 'M256 290 L264 278 L272 289 L280 280 L286 288 Z', fill: '#FFD93D' },
    ],
    arm: [
      // suit sleeve + shirt cuff, flipper tip poking out
      { d: 'M-15 0 A15 15 0 0 1 15 0 C27 36 27 80 23 106 L-23 106 C-27 80 -27 36 -15 0 Z', fill: SUIT_LIGHT },
      { d: 'M-24 102 L24 102 C24 108 23 114 21 118 L-21 118 C-23 114 -24 108 -24 102 Z', fill: '#FFFFFF' },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* Shelly the turtle (with a swoop of hair)                             */
/* ------------------------------------------------------------------ */

const TURTLE: CharacterArt = {
  name: 'Shelly the turtle',
  arm: [
    { d: 'M-17 0 A17 17 0 0 1 17 0 C31 34 27 86 11 110 C5 120 -5 120 -11 110 C-27 86 -31 34 -17 0 Z', fill: '#6FBB61' },
  ],
  shoulder: { x: 104, y: 238 },
  armRest: 28,
  body: [
    // shell
    {
      d: 'M60 230 C60 168 120 140 196 140 C272 140 334 168 334 236 C334 330 292 392 196 392 C100 392 60 330 60 230 Z',
      fill: '#3E8E4F',
    },
    {
      d: 'M290 160 C324 186 334 214 334 238 C334 330 292 392 196 392 C260 372 300 330 300 250 C300 210 296 184 290 160 Z',
      fill: '#2F7540',
    },
    { d: 'M80 214 C92 178 126 160 160 156 C120 176 98 204 92 236 Z', fill: '#56A865' },
    // feet
    {
      d: 'M104 380 C104 362 120 354 140 354 C160 354 172 364 172 382 L172 414 C172 428 158 434 138 434 C118 434 104 428 104 414 Z',
      fill: '#78C46A',
    },
    {
      d: 'M220 380 C220 362 234 354 254 354 C274 354 290 362 290 380 L290 414 C290 428 276 434 256 434 C236 434 220 428 220 414 Z',
      fill: '#78C46A',
    },
    {
      d: 'M104 412 C120 422 156 422 172 412 L172 416 C172 428 158 434 138 434 C118 434 104 428 104 416 Z',
      fill: '#5FAE55',
    },
    {
      d: 'M220 412 C236 422 274 422 290 412 L290 416 C290 428 276 434 256 434 C236 434 220 428 220 416 Z',
      fill: '#5FAE55',
    },
    // belly plate
    {
      d: 'M196 176 C258 176 298 214 298 276 C298 340 258 378 196 378 C134 378 94 340 94 276 C94 214 134 176 196 176 Z',
      fill: '#FFE9A8',
    },
    {
      d: 'M104 300 C110 350 148 378 196 378 C244 378 282 350 288 300 C284 356 248 384 196 384 C144 384 108 356 104 300 Z',
      fill: '#F5D57E',
    },
    { d: 'M193 186 h6 v182 h-6 Z', fill: '#EBC66A' },
    { d: 'M110 238 C160 250 232 250 282 238 L282 244 C232 256 160 256 110 244 Z', fill: '#EBC66A' },
    { d: 'M104 298 C160 310 232 310 288 298 L288 304 C232 316 160 316 104 304 Z', fill: '#EBC66A' },
    // head
    {
      d: 'M196 22 C278 22 324 68 324 124 C324 186 270 216 196 216 C122 216 68 186 68 124 C68 68 114 22 196 22 Z',
      fill: '#78C46A',
    },
    {
      d: 'M300 66 C318 84 324 104 324 124 C324 186 270 216 196 216 C262 202 302 170 306 124 C308 104 306 82 300 66 Z',
      fill: '#5FAE55',
    },
    // hair: a big happy swoop + two curls
    {
      d: 'M150 34 C150 6 196 -6 226 10 C252 24 254 50 236 58 C232 38 214 26 194 30 C176 34 166 46 150 34 Z',
      fill: '#8B5A2B',
    },
    { d: 'M128 46 C122 26 140 12 156 20 C146 28 146 40 152 48 C144 56 132 56 128 46 Z', fill: '#A86B3C' },
    { d: 'M226 16 C248 6 270 20 266 40 C258 30 246 28 236 32 Z', fill: '#A86B3C' },
    { d: 'M176 20 C190 8 214 8 226 16 C208 16 192 22 182 32 Z', fill: '#B98049' },
  ],
  bodyEllipses: [
    { cx: 108, cy: 156, rx: 20, ry: 11, fill: '#FF9EAE' },
    { cx: 284, cy: 156, rx: 20, ry: 11, fill: '#FF9EAE' },
  ],
  eyes: { l: { x: 140, y: 114 }, r: { x: 252, y: 114 }, rx: 17, ry: 21, color: EYE },
  glasses: {
    color: '#2F5E3A',
    r: 43,
    bridge: 'M183 118 C189 108 203 108 209 118',
    temples: ['M97 110 L72 104', 'M295 110 L320 104'],
  },
  mouthTop: { x: 196, y: 164 },
  mouth: [
    { d: 'M166 164 C176 168 216 168 226 164 C222 186 210 200 196 200 C182 200 170 186 166 164 Z', fill: MOUTH },
    { d: 'M178 188 C186 180 206 180 214 188 C208 196 202 200 196 200 C190 200 184 196 178 188 Z', fill: TONGUE },
  ],
  face: [
    { d: 'M170 160 C182 154 210 154 222 160 C214 168 204 170 196 170 C188 170 178 168 170 160 Z', fill: '#5FAE55' },
  ],
};

/* ------------------------------------------------------------------ */
/* Bruno the bear (in a red zip-up jacket)                              */
/* ------------------------------------------------------------------ */

const BEAR: CharacterArt = {
  name: 'Bruno the bear',
  arm: [
    { d: 'M-19 0 A19 19 0 0 1 19 0 C29 40 25 82 15 100 L-15 100 C-25 82 -29 40 -19 0 Z', fill: '#E5484D' },
    { d: 'M-16 94 h32 v12 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 Z', fill: '#C9353A' },
    { d: 'M0 104 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0', fill: '#A86B3C' },
  ],
  shoulder: { x: 104, y: 238 },
  armRest: 26,
  body: [
    // ears
    { d: 'M88 6 a40 40 0 1 0 0.1 0 Z', fill: '#A86B3C' },
    { d: 'M88 26 a22 22 0 1 0 0.1 0 Z', fill: '#F2B98A' },
    { d: 'M304 6 a40 40 0 1 0 0.1 0 Z', fill: '#8F5A31' },
    { d: 'M304 26 a22 22 0 1 0 0.1 0 Z', fill: '#F2B98A' },
    // legs + feet
    {
      d: 'M100 372 C100 352 118 344 140 344 C162 344 176 354 176 374 L176 412 C176 428 160 434 138 434 C116 434 100 428 100 412 Z',
      fill: '#A86B3C',
    },
    {
      d: 'M216 374 C216 354 230 344 252 344 C274 344 292 352 292 372 L292 412 C292 428 276 434 254 434 C232 434 216 428 216 412 Z',
      fill: '#A86B3C',
    },
    { d: 'M114 418 a24 12 0 1 0 48 0 a24 12 0 1 0 -48 0 Z', fill: '#F2B98A' },
    { d: 'M230 418 a24 12 0 1 0 48 0 a24 12 0 1 0 -48 0 Z', fill: '#F2B98A' },
    // jacket
    {
      d: 'M196 172 C268 172 314 222 314 292 C314 362 272 400 196 400 C120 400 78 362 78 292 C78 222 124 172 196 172 Z',
      fill: '#E5484D',
    },
    {
      d: 'M284 202 C304 226 314 256 314 292 C314 362 272 400 196 400 C254 382 288 344 290 288 C292 256 290 226 284 202 Z',
      fill: '#C9353A',
    },
    // open front shows the tummy, zipper teeth either side
    {
      d: 'M196 236 C226 236 240 270 240 312 C240 356 224 392 196 392 C168 392 152 356 152 312 C152 270 166 236 196 236 Z',
      fill: '#F2D2AE',
    },
    {
      d: 'M150 312 C150 266 166 232 196 232 L196 238 C170 238 158 270 158 312 C158 354 172 388 196 392 L196 398 C166 396 150 356 150 312 Z',
      fill: '#F4F4F6',
    },
    {
      d: 'M242 312 C242 266 226 232 196 232 L196 238 C222 238 234 270 234 312 C234 354 220 388 196 392 L196 398 C226 396 242 356 242 312 Z',
      fill: '#F4F4F6',
    },
    // pocket + patch
    { d: 'M256 322 h34 a6 6 0 0 1 6 6 v20 a6 6 0 0 1 -6 6 h-34 Z', fill: '#C9353A' },
    { d: 'M110 262 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 Z', fill: '#FFD93D' },
    // collar
    {
      d: 'M128 206 C150 222 176 228 196 228 C216 228 242 222 264 206 L272 222 C246 240 220 246 196 246 C172 246 146 240 120 222 Z',
      fill: '#F4F4F6',
    },
    // head
    {
      d: 'M196 12 C282 12 330 64 330 128 C330 196 274 230 196 230 C118 230 62 196 62 128 C62 64 110 12 196 12 Z',
      fill: '#A86B3C',
    },
    {
      d: 'M304 56 C324 78 330 102 330 128 C330 196 274 230 196 230 C266 214 308 178 310 126 C312 102 310 76 304 56 Z',
      fill: '#8F5A31',
    },
    { d: 'M118 36 C146 20 192 16 224 22 C188 28 150 42 128 62 C112 74 104 58 118 36 Z', fill: '#BF8452' },
    // muzzle
    {
      d: 'M196 132 C240 132 268 156 268 182 C268 208 238 222 196 222 C154 222 124 208 124 182 C124 156 152 132 196 132 Z',
      fill: '#F2D2AE',
    },
  ],
  bodyEllipses: [
    { cx: 102, cy: 160, rx: 20, ry: 11, fill: '#FF9EAE' },
    { cx: 290, cy: 160, rx: 20, ry: 11, fill: '#FF9EAE' },
  ],
  eyes: { l: { x: 140, y: 114 }, r: { x: 252, y: 114 }, rx: 17, ry: 21, color: EYE },
  glasses: {
    color: '#4A2C17',
    r: 43,
    bridge: 'M183 118 C189 108 203 108 209 118',
    temples: ['M97 110 L72 104', 'M295 110 L320 104'],
  },
  mouthTop: { x: 196, y: 178 },
  mouth: [
    { d: 'M174 178 C184 182 208 182 218 178 C216 198 206 210 196 210 C186 210 176 198 174 178 Z', fill: MOUTH },
    { d: 'M182 200 C188 194 204 194 210 200 C206 206 200 210 196 210 C192 210 186 206 182 200 Z', fill: TONGUE },
  ],
  face: [
    { d: 'M176 158 C180 148 212 148 216 158 C216 168 206 176 196 176 C186 176 176 168 176 158 Z', fill: '#3A2416' },
    { d: 'M184 155 a6 3.5 0 1 0 12 0 a6 3.5 0 1 0 -12 0 Z', fill: '#FFFFFF', opacity: 0.6 },
  ],
};

export const CHARACTER_ART: Record<CharacterKind, CharacterArt> = { fin: FIN, turtle: TURTLE, bear: BEAR };
