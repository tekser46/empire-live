import { createRoot } from 'react-dom/client';
import './hud/hud.css';

const root = createRoot(document.getElementById('root')!);
if (new URLSearchParams(window.location.search).has('sunucu')) {
  // the AI presenter's own window: only the character, nothing of the game
  void import('./hud/Presenter').then(({ PresenterWindow }) => root.render(<PresenterWindow />));
} else {
  void import('./App').then(({ App }) => root.render(<App />));
}
