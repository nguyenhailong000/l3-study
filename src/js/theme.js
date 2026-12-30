// Sáng/tối và cỡ chữ.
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
export const look = () => {
  document.body.classList.toggle('dark', S.dark);
  document.documentElement.style.setProperty('--fs', (small() ? S.fsm || 15 : S.fs) + 'px');
  contrast();
};
