/* Reuse the keyboard-accessible pause button as the thumb control. */
document.addEventListener('DOMContentLoaded', () => {
  const deck=document.querySelector('#touchDock .touch-controls > .touch-right');
  if(!deck)return;
  const pause=document.getElementById('pause');
  pause.className='touch-action'+(deck.childElementCount?'':' touch-primary');
  pause.dataset.action='pause';
  deck.append(pause);
  const tools=document.getElementById('game-more');
  if(tools)document.querySelector('.topbar').append(tools);
}, {once:true});
