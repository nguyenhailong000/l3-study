// Sáng/tối, cỡ chữ và chuyển động.
import { small } from './dom.js';
import { contrast } from './figures.js';
import { S } from './state.js';

addEventListener('resize', () => {
  const v = small() ? 1 : 0;
  if (v !== look.v) {
    look.v = v;
    look();
  }
});
/* Chuyển động: lựa chọn ở Profile nằm riêng trên từng máy. Chưa chọn thì theo cài đặt của máy. */
const MOTION = 'cfa3app-motion';
const system = matchMedia('(prefers-reduced-motion: reduce)');
export const systemStill = () => system.matches;
export const motion = () => localStorage.getItem(MOTION) || 'auto';
export const setMotion = (v) => {
  v === 'auto' ? localStorage.removeItem(MOTION) : localStorage.setItem(MOTION, v);
  look();
};
export const isStill = () => motion() === 'off' || (motion() === 'auto' && system.matches);
system.addEventListener('change', () => look());

export const look = () => {
  document.documentElement.classList.toggle('still', isStill());
  document.body.classList.toggle('dark', S.dark);
  document.documentElement.style.setProperty('--fs', (small() ? S.fsm || 15 : S.fs) + 'px');
  contrast();
};
