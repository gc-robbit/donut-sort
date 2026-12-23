import { createGameState, playMove } from '../game/engine';
import { PROTOTYPE_LEVELS } from '../game/levels';
import { getPourCount, getTopRun } from '../game/rules';
import type { BoardState, GameStatus } from '../game/types';
import { renderBoard } from './renderBoard';
import { renderHud, renderMonster } from './renderHud';

const DEFAULT_MESSAGE = 'Tap a pole, then tap a destination.';

export function mountApp(root: HTMLDivElement): void {
  let levelIndex = 0;
  let state: BoardState = createGameState(PROTOTYPE_LEVELS[levelIndex]);
  let gameStatus: GameStatus = 'playing';
  let selectedPole: number | null = null;
  let invalidPole: number | null = null;
  let statusMessage = DEFAULT_MESSAGE;

  root.innerHTML = `
    <main class="app">
      <div id="hud-slot"></div>
      <section class="game-shell" aria-label="Game board">
        <p class="status" id="status" role="status"></p>
        <div id="board-slot"></div>
        <div id="table-slot"></div>
      </section>
    </main>
  `;

  const hudSlot = root.querySelector<HTMLDivElement>('#hud-slot')!;
  const boardSlot = root.querySelector<HTMLDivElement>('#board-slot')!;
  const tableSlot = root.querySelector<HTMLDivElement>('#table-slot')!;
  const statusEl = root.querySelector<HTMLParagraphElement>('#status')!;

  function render(): void {
    hudSlot.innerHTML = renderHud(levelIndex + 1, PROTOTYPE_LEVELS.length, gameStatus);
    boardSlot.innerHTML = renderBoard(state, selectedPole, invalidPole);
    tableSlot.innerHTML = renderMonster();
    statusEl.textContent = statusMessage;

    hudSlot.querySelector<HTMLButtonElement>('#retry-btn')?.addEventListener('click', resetLevel);
    hudSlot.querySelector<HTMLButtonElement>('#levels-btn')?.addEventListener('click', () => {
      statusMessage = 'Level select will be added with game flow.';
      statusEl.textContent = statusMessage;
    });
  }

  function resetLevel(): void {
    state = createGameState(PROTOTYPE_LEVELS[levelIndex]);
    gameStatus = 'playing';
    selectedPole = null;
    invalidPole = null;
    statusMessage = DEFAULT_MESSAGE;
    render();
  }

  function handlePoleTap(index: number): void {
    invalidPole = null;

    if (gameStatus !== 'playing') {
      statusMessage = gameStatus === 'won'
        ? 'Level complete! Retry or choose another level.'
        : 'No legal moves left — press Retry.';
      statusEl.textContent = statusMessage;
      return;
    }

    if (selectedPole === null) {
      const run = getTopRun(state.poles[index] ?? []);
      if (!run) {
        statusMessage = 'That pole is empty — pick a pole with donuts.';
        statusEl.textContent = statusMessage;
        return;
      }
      selectedPole = index;
      statusMessage = `Pole ${index + 1}: ${run.count} donut${run.count === 1 ? '' : 's'} lifted — tap a destination.`;
      render();
      return;
    }

    if (selectedPole === index) {
      selectedPole = null;
      statusMessage = DEFAULT_MESSAGE;
      render();
      return;
    }

    if (getPourCount(state, selectedPole, index) === 0) {
      invalidPole = index;
      statusMessage = 'Can’t pour there — try an empty pole or a matching top donut.';
      render();
      return;
    }

    const result = playMove(state, selectedPole, index);
    state = result.state;
    gameStatus = result.status;
    selectedPole = null;
    invalidPole = null;

    if (gameStatus === 'won') {
      statusMessage = 'Level complete! The blob monster is happy.';
    } else if (gameStatus === 'stuck') {
      statusMessage = 'No legal moves left — press Retry.';
    } else if (result.clearedPoles.length > 0) {
      statusMessage = 'Chomp! A completed pole was cleared.';
    } else {
      statusMessage = DEFAULT_MESSAGE;
    }

    render();
  }

  boardSlot.addEventListener('click', (event) => {
    const pole = (event.target as HTMLElement).closest<HTMLElement>('.pole');
    if (pole?.dataset.poleIndex !== undefined) {
      handlePoleTap(Number(pole.dataset.poleIndex));
    }
  });

  boardSlot.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const pole = (event.target as HTMLElement).closest<HTMLElement>('.pole');
    if (pole?.dataset.poleIndex === undefined) return;
    event.preventDefault();
    handlePoleTap(Number(pole.dataset.poleIndex));
  });

  render();
}
