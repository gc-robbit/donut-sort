import { buildAnimationState, createGameState, playMove } from '../game/engine';
import { LEVELS } from '../game/levels';
import { applyPour, getPourCount, getTopRun, isPoleDisabled } from '../game/rules';
import type { BoardState, GameStatus, MoveResult } from '../game/types';
import { animateClear, animatePour, animateVictory, clearTransientEffects, prefersReducedMotion, triggerCaneWobble } from './animations';
import { createAudio } from './audio';
import { renderBoard } from './renderBoard';
import { formatLevelLabel, renderHud, renderMonster } from './renderHud';
import { LEVELS_PER_PAGE, renderOverlay, type OverlayKind } from './renderOverlay';
import { renderDonutSprites } from './renderSprites';
import { createCompletedSet, isLevelUnlocked, loadProgress, saveProgress, withCompletedLevel, withLastLevel } from './storage';

export function mountApp(root: HTMLDivElement): void {
  const levelIds = LEVELS.map((level) => level.id);
  const audio = createAudio();
  let progress = loadProgress();
  const savedIndex = LEVELS.findIndex((level) => level.id === progress.lastLevelId);
  let levelIndex = savedIndex >= 0 ? savedIndex : 0;

  let state: BoardState = createGameState(LEVELS[levelIndex]);
  let gameStatus: GameStatus = 'playing';
  let selectedPole: number | null = null;
  let invalidPole: number | null = null;
  let animating = false;
  let overlay: OverlayKind = 'none';
  let overlayBeforeHowto: OverlayKind = 'none';
  let levelPage = 0;
  let statusMessage = '';
  let loadToken = 0;
  let eatenDonuts = 0;
  let levelDonutCount = 1;
  let lookTarget: number | null = null;

  root.innerHTML = `
    ${renderDonutSprites()}
    <main class="app">
      <div id="hud-slot"></div>
      <section class="game-shell" aria-label="Game board">
        <div class="board-topbar">
          <p class="status" id="status" role="status"></p>
          <p class="level-pill" id="level-label"></p>
        </div>
        <div id="board-slot"></div>
        <div id="table-slot"></div>
      </section>
      <div id="overlay-slot"></div>
    </main>
  `;

  const hudSlot = root.querySelector<HTMLDivElement>('#hud-slot')!;
  const boardSlot = root.querySelector<HTMLDivElement>('#board-slot')!;
  const tableSlot = root.querySelector<HTMLDivElement>('#table-slot')!;
  const overlaySlot = root.querySelector<HTMLDivElement>('#overlay-slot')!;
  const statusEl = root.querySelector<HTMLParagraphElement>('#status')!;
  const levelLabel = root.querySelector<HTMLParagraphElement>('#level-label')!;
  const shell = root.querySelector<HTMLElement>('.game-shell')!;

  /** Keep the monster's gaze and belly in sync with the current board. */
  function syncMonsterVisuals(): void {
    const monster = tableSlot.querySelector<HTMLElement>('.monster');
    if (!monster) return;
    const fill = Math.min(1, eatenDonuts / levelDonutCount);
    monster.style.setProperty('--belly-x', String(1 + fill * 0.06));
    monster.style.setProperty('--belly-y', String(1 + fill * 0.04));
    monster.style.setProperty('--belly-scale', String(1 + fill * 0.18));

    let lookX = 0;
    let lookY = 0;
    if (lookTarget !== null) {
      const board = boardSlot.querySelector<HTMLElement>('#board');
      const poleEl = board?.querySelector<HTMLElement>(`.pole[data-pole-index="${lookTarget}"]`);
      if (board && poleEl) {
        const boardRect = board.getBoundingClientRect();
        const poleRect = poleEl.getBoundingClientRect();
        const dx = (poleRect.left + poleRect.width / 2) - (boardRect.left + boardRect.width / 2);
        lookX = Math.max(-3.5, Math.min(3.5, dx / Math.max(1, boardRect.width) * 7));
        lookY = -1.5;
      }
    }
    monster.style.setProperty('--look-x', `${lookX.toFixed(1)}px`);
    monster.style.setProperty('--look-y', `${lookY.toFixed(1)}px`);
  }

  function render(): void {
    // Keep slot-line geometry in sync with the rules (also inherited by flying pole clones).
    root.style.setProperty('--capacity', String(state.capacity));
    hudSlot.innerHTML = renderHud(levelIndex + 1, LEVELS.length, gameStatus, audio.enabled);
    boardSlot.innerHTML = renderBoard(state, selectedPole, invalidPole);
    tableSlot.innerHTML = renderMonster(false, gameStatus === 'won');
    syncMonsterVisuals();
    const completed = createCompletedSet(progress);
    overlaySlot.innerHTML = renderOverlay({
      kind: overlay,
      levelIds,
      completedLevelIds: progress.completedLevelIds,
      isUnlocked: (index) => isLevelUnlocked(progress, index, levelIds, completed),
      currentLevelIndex: levelIndex,
      isLastLevel: levelIndex === LEVELS.length - 1,
      levelPage,
    });
    statusEl.textContent = statusMessage;
    levelLabel.textContent = formatLevelLabel(levelIndex + 1, LEVELS.length, gameStatus);
    setControlsDisabled(animating);
    bindOverlayButtons(completed);

    if (overlay === 'levels') {
      // Reveal the current level on small screens when a chapter page scrolls.
      overlaySlot.querySelector<HTMLElement>('.level-btn.is-current')?.scrollIntoView({ block: 'nearest' });
    }

    hudSlot.querySelector<HTMLButtonElement>('#audio-btn')?.addEventListener('click', () => {
      // Update in place so toggling mid-animation doesn't reset the board DOM.
      const on = audio.toggle();
      const button = hudSlot.querySelector<HTMLButtonElement>('#audio-btn');
      if (button) {
        button.textContent = on ? '🔊' : '🔇';
        button.setAttribute('aria-pressed', String(on));
        button.setAttribute('aria-label', on ? 'Mute music and sounds' : 'Unmute music and sounds');
      }
    });
    hudSlot.querySelector<HTMLButtonElement>('#howto-btn')?.addEventListener('click', () => {
      overlayBeforeHowto = overlay;
      overlay = 'howto';
      render();
    });
    hudSlot.querySelector<HTMLButtonElement>('#retry-btn')?.addEventListener('click', resetLevel);
    hudSlot.querySelector<HTMLButtonElement>('#levels-btn')?.addEventListener('click', openLevels);
  }

  function openLevels(): void {
    levelPage = Math.floor(levelIndex / LEVELS_PER_PAGE);
    overlay = 'levels';
    render();
  }

  function setControlsDisabled(disabled: boolean): void {
    hudSlot.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
      button.disabled = disabled && button.id !== 'audio-btn' && button.id !== 'howto-btn';
    });
  }

  function bindOverlayButtons(completed: ReadonlySet<string>): void {
    overlaySlot.querySelector<HTMLButtonElement>('#close-overlay-btn')?.addEventListener('click', () => {
      overlay = overlay === 'howto'
        ? overlayBeforeHowto
        : gameStatus === 'won' ? 'win' : gameStatus === 'stuck' ? 'stuck' : 'none';
      render();
    });
    overlaySlot.querySelector<HTMLButtonElement>('#next-btn')?.addEventListener('click', () => {
      loadLevel(levelIndex + 1);
    });
    overlaySlot.querySelector<HTMLButtonElement>('#retry-overlay-btn')?.addEventListener('click', resetLevel);
    overlaySlot.querySelector<HTMLButtonElement>('#levels-overlay-btn')?.addEventListener('click', openLevels);
    overlaySlot.querySelector<HTMLButtonElement>('#levels-prev-btn')?.addEventListener('click', () => {
      levelPage = Math.max(0, levelPage - 1);
      render();
    });
    overlaySlot.querySelector<HTMLButtonElement>('#levels-next-btn')?.addEventListener('click', () => {
      levelPage++;
      render();
    });
    overlaySlot.querySelectorAll<HTMLButtonElement>('.level-btn[data-level-index]').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.levelIndex);
        if (isLevelUnlocked(progress, index, levelIds, completed)) loadLevel(index);
      });
    });
  }

  /** Update selection/lift/invalid classes in place so CSS transitions can play. */
  function updateSelectionVisuals(): void {
    const board = boardSlot.querySelector<HTMLElement>('#board');
    if (!board) return;

    board.querySelectorAll<HTMLElement>('.pole').forEach((poleEl) => {
      if (poleEl.dataset.poleIndex === undefined) return;
      const index = Number(poleEl.dataset.poleIndex);
      poleEl.classList.toggle('is-selected', index === selectedPole);
      poleEl.classList.toggle('is-invalid', index === invalidPole);

      const donuts = Array.from(poleEl.querySelectorAll<HTMLElement>('.donut'));
      const run = index === selectedPole ? getTopRun(state.poles[index] ?? []) : null;
      const liftFrom = run ? donuts.length - run.count : donuts.length;
      donuts.forEach((donut, slot) => {
        donut.classList.toggle('is-lifted', slot >= liftFrom && run !== null);
      });
    });

    if (invalidPole !== null) {
      const invalidEl = board.querySelector<HTMLElement>(`.pole[data-pole-index="${invalidPole}"]`);
      if (invalidEl) {
        invalidEl.classList.remove('is-invalid');
        void invalidEl.offsetWidth; // restart shake animation
        invalidEl.classList.add('is-invalid');
      }
    }
    syncMonsterVisuals();
  }

  /** Stereo position of a pole relative to the board center, for spatial audio. */
  function polePan(index: number): number {
    const count = state.poles.length;
    if (count <= 1) return 0;
    const board = boardSlot.querySelector<HTMLElement>('#board');
    const poleEl = board?.querySelector<HTMLElement>(`.pole[data-pole-index="${index}"]`);
    const boardRect = board?.getBoundingClientRect();
    if (poleEl && boardRect && boardRect.width > 0) {
      const rect = poleEl.getBoundingClientRect();
      const ratio = (rect.left + rect.width / 2 - (boardRect.left + boardRect.width / 2)) / (boardRect.width / 2);
      return Math.max(-0.8, Math.min(0.8, ratio));
    }
    return (index / (count - 1)) * 1.6 - 0.8;
  }

  /** Brighten the adaptive music bed as poles are retired. */
  function syncAudioIntensity(): void {
    const retired = state.disabledPoles?.filter(Boolean).length ?? 0;
    audio.setIntensity(state.poles.length > 0 ? retired / state.poles.length : 0);
  }

  function loadLevel(index: number): void {
    loadToken++;
    clearTransientEffects(shell);
    levelIndex = index;
    state = createGameState(LEVELS[levelIndex]);
    eatenDonuts = 0;
    levelDonutCount = Math.max(1, state.poles.reduce((sum, pole) => sum + pole.length, 0));
    lookTarget = null;
    audio.setIntensity(0);
    gameStatus = 'playing';
    selectedPole = null;
    invalidPole = null;
    overlay = 'none';
    statusMessage = '';
    progress = withLastLevel(progress, LEVELS[levelIndex].id);
    saveProgress(progress);
    render();
  }

  function resetLevel(): void {
    if (animating) return;
    loadLevel(levelIndex);
  }

  async function runMoveAnimation(pouredState: BoardState, result: MoveResult): Promise<void> {
    if (prefersReducedMotion()) return;

    const board = boardSlot.querySelector<HTMLElement>('#board');
    const monster = tableSlot.querySelector<HTMLElement>('.monster');
    if (!board || !monster) return;

    await animatePour(shell, board, result.pour);
    boardSlot.innerHTML = renderBoard(pouredState, null, null);

    const pouredBoard = boardSlot.querySelector<HTMLElement>('#board');
    if (!pouredBoard) return;

    if (result.status === 'won') {
      await animateVictory(shell, pouredBoard, monster, result);
      return;
    }
    for (const poleIndex of result.clearedPoles) {
      await animateClear(shell, pouredBoard, poleIndex, monster);
    }
    if (result.eatenEmptyPoles.length > 0) {
      await Promise.all(
        result.eatenEmptyPoles.map((poleIndex, i) =>
          animateClear(shell, pouredBoard, poleIndex, monster, 240, i * 60),
        ),
      );
    }
  }

  async function handlePoleTap(index: number): Promise<void> {
    if (animating || isPoleDisabled(state, index)) return;
    invalidPole = null;

    if (gameStatus !== 'playing') {
      statusMessage = gameStatus === 'stuck' ? 'No legal moves left — press Retry.' : '';
      statusEl.textContent = statusMessage;
    levelLabel.textContent = formatLevelLabel(levelIndex + 1, LEVELS.length, gameStatus);
      updateSelectionVisuals();
      return;
    }

    if (selectedPole === null) {
      const run = getTopRun(state.poles[index] ?? []);
      if (!run) {
        audio.play('invalid', 1, { pan: polePan(index) });
        statusMessage = 'That pole is empty — pick a pole with donuts.';
        statusEl.textContent = statusMessage;
    levelLabel.textContent = formatLevelLabel(levelIndex + 1, LEVELS.length, gameStatus);
        updateSelectionVisuals();
        return;
      }
      audio.play('select', 1, { pan: polePan(index), pitch: (run.type % 4) * 2 });
      selectedPole = index;
      lookTarget = index;
      statusMessage = '';
      statusEl.textContent = '';
      updateSelectionVisuals();
      return;
    }

    if (selectedPole === index) {
      audio.play('select', 1, { pan: polePan(index), pitch: -3 });
      selectedPole = null;
      lookTarget = null;
      statusMessage = '';
      statusEl.textContent = '';
      updateSelectionVisuals();
      return;
    }

    if (getPourCount(state, selectedPole, index) === 0) {
      audio.play('invalid', 1, { pan: polePan(index) });
      invalidPole = index;
      statusMessage = 'Can’t pour there — try an empty pole or a matching top donut.';
      statusEl.textContent = statusMessage;
    levelLabel.textContent = formatLevelLabel(levelIndex + 1, LEVELS.length, gameStatus);
      updateSelectionVisuals();
      return;
    }

    const poured = applyPour(state, selectedPole, index);
    const result = playMove(state, selectedPole, index);

    audio.play('pour', result.pour.count, {
      pan: polePan(result.pour.from),
      panTo: polePan(result.pour.to),
      pitch: ((getTopRun(state.poles[result.pour.from])?.type ?? 0) % 4) * 2,
    });
    const hasClear = result.clearedPoles.length > 0 || result.eatenEmptyPoles.length > 0;
    if (hasClear || result.status === 'won') {
      if (result.status === 'won' && !prefersReducedMotion()) audio.play('jump');
      const chompDelay = prefersReducedMotion() ? 100 : result.status === 'won' ? 450 : 200;
      window.setTimeout(() => audio.play('chomp'), chompDelay);
    }

    eatenDonuts += result.clearedPoles.length * state.capacity;
    lookTarget = index;
    selectedPole = null;
    invalidPole = null;
    animating = true;
    setControlsDisabled(true);
    statusMessage = '';
    statusEl.textContent = '';
    updateSelectionVisuals();

    try {
      await runMoveAnimation(buildAnimationState(poured.state, result), result);
    } finally {
      animating = false;
    }

    state = result.state;
    gameStatus = result.status;
    syncAudioIntensity();

    if (gameStatus === 'won') {
      audio.play('win');
      progress = withCompletedLevel(progress, LEVELS[levelIndex].id);
      saveProgress(progress);
      statusMessage = '';
      // Let the monster's full-belly snooze play before the win card covers the board.
      if (prefersReducedMotion()) {
        overlay = 'win';
      } else {
        const token = loadToken;
        window.setTimeout(() => {
          if (loadToken === token && gameStatus === 'won' && overlay === 'none') {
            overlay = 'win';
            render();
          }
        }, 950);
      }
    } else if (gameStatus === 'stuck') {
      audio.play('stuck');
      statusMessage = 'No legal moves left — press Retry.';
      overlay = 'stuck';
    } else {
      statusMessage = '';
    }

    lookTarget = null;
    render();
    triggerCaneWobble(boardSlot, result.pour.to);
  }

  boardSlot.addEventListener('click', (event) => {
    const pole = (event.target as HTMLElement).closest<HTMLElement>('.pole');
    if (pole?.dataset.poleIndex !== undefined) {
      void handlePoleTap(Number(pole.dataset.poleIndex));
    }
  });

  boardSlot.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const pole = (event.target as HTMLElement).closest<HTMLElement>('.pole');
    if (pole?.dataset.poleIndex === undefined) return;
    event.preventDefault();
    void handlePoleTap(Number(pole.dataset.poleIndex));
  });

  progress = withLastLevel(progress, LEVELS[levelIndex].id);
  saveProgress(progress);
  render();
}
