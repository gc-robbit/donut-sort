import { createGameState } from '../game/engine';
import { PROTOTYPE_LEVELS } from '../game/levels';
import type { BoardState } from '../game/types';
import { renderBoard } from './renderBoard';
import { renderHud, renderMonster, renderStatusMessage } from './renderHud';

export function mountApp(root: HTMLDivElement): void {
  let levelIndex = 0;
  let state: BoardState = createGameState(PROTOTYPE_LEVELS[levelIndex]);
  let selectedPole: number | null = null;
  let statusMessage = 'Board rendering ready — tap-to-pour controls come next.';

  function render(): void {
    root.innerHTML = `
      <main class="app">
        ${renderHud(levelIndex + 1, PROTOTYPE_LEVELS.length, 'playing')}
        <section class="game-shell" aria-label="Game board">
          ${renderStatusMessage(statusMessage)}
          ${renderBoard(state, selectedPole)}
          ${renderMonster()}
        </section>
      </main>
    `;

    root.querySelector<HTMLButtonElement>('#retry-btn')?.addEventListener('click', () => {
      state = createGameState(PROTOTYPE_LEVELS[levelIndex]);
      selectedPole = null;
      statusMessage = `Level ${levelIndex + 1} reset.`;
      render();
    });

    root.querySelector<HTMLButtonElement>('#levels-btn')?.addEventListener('click', () => {
      statusMessage = 'Level select will be added with game flow.';
      const status = root.querySelector<HTMLParagraphElement>('#status');
      if (status) status.textContent = statusMessage;
    });
  }

  render();
}
