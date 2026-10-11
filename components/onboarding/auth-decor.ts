import type { Decor } from '@/components/onboarding/design-kit';
import { BV } from '@/constants/onboarding-theme';

/** Background decoration shared by the auth chooser, Log In and Sign Up screens. */
export const AUTH_DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 300, y: 240, r: 290 },
    { t: 'circle', x: 1830, y: 1340, r: 350 },
    { t: 'star', x: 915, y: 215, size: 50, color: BV.coral, rot: -10 },
    { t: 'star', x: 1930, y: 900, size: 55, color: BV.purple },
    { t: 'star', x: 180, y: 620, size: 65, color: BV.gold, rot: 10 },
    { t: 'dot', x: 1720, y: 210, d: 40, color: BV.gold },
    { t: 'dot', x: 130, y: 1150, d: 34, color: BV.purple },
    { t: 'dot', x: 900, y: 1330, d: 44, color: BV.success },
  ],
  port: [
    { t: 'circle', x: 170, y: 210, r: 300 },
    { t: 'circle', x: 1400, y: 1840, r: 340 },
    { t: 'star', x: 1300, y: 330, size: 55, color: BV.coral, rot: -10 },
    { t: 'star', x: 130, y: 610, size: 65, color: BV.gold, rot: 10 },
    { t: 'star', x: 1360, y: 1000, size: 55, color: BV.purple },
    { t: 'dot', x: 130, y: 1480, d: 40, color: BV.success },
    { t: 'dot', x: 1320, y: 1560, d: 40, color: BV.gold },
  ],
};
