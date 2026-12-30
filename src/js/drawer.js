// Ngăn note trượt ra khi bấm từ một câu hỏi.
import { $ } from './dom.js';
import { fill } from './figures.js';
import { go } from './router.js';
import { app, notesReady } from './state.js';
import { noteTitle } from './stats.js';

let dnote = null;
export function openD(l) {
  if (!app.notes) return void notesReady.then(() => openD(l));
  const [id, sid, title] = l;
  dnote = id;
  $('#drawer').classList.add('on');
  $('#scrim').classList.add('on');
  $('#dt').textContent = noteTitle(id);
  const upTo = fill($('#dbody'), id);
  $('#dbody').scrollTop = 0;
  if (sid) {
    const box = $('#dbody');
    let t = box.querySelector('#' + CSS.escape(sid));
    const norm = (s) => s.replace(/\s+/g, ' ').trim();
    if (!t || norm(t.textContent) !== norm(title))
      t = [...box.querySelectorAll('h3,h4')].find((h) => norm(h.textContent) === norm(title)) || t;
    if (t) {
      upTo(t);
      requestAnimationFrame(() => {
        t.scrollIntoView();
        t.classList.add('flash');
      });
      setTimeout(() => {
        if (t.isConnected) t.scrollIntoView();
      }, 380);
    }
  }
}

let dt = 0;
export function closeD() {
  const d = $('#drawer');
  if (!d.classList.contains('on')) return;
  d.classList.remove('on');
  $('#scrim').classList.remove('on');
  clearTimeout(dt);
  dt = setTimeout(() => {
    if (!d.classList.contains('on')) $('#dbody').innerHTML = '';
  }, 260);
}

$('#scrim').onclick = closeD;
$('#dx').onclick = closeD;
$('#dfull').onclick = () => go('note:' + dnote);
