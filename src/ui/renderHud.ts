import type { GameStatus } from '../game/types';

export function renderHud(levelNumber: number, totalLevels: number, status: GameStatus): string {
  const heading = status === 'won' ? 'Level complete!' : status === 'stuck' ? 'No moves left' : `Level ${levelNumber} / ${totalLevels}`;

  return `
    <header class="hud">
      <div class="title-wrap">
        <h1>Donut Sort</h1>
        <p id="level-label">${heading}</p>
      </div>
      <div class="controls">
        <button type="button" id="retry-btn">Retry</button>
        <button type="button" id="levels-btn">Levels</button>
      </div>
    </header>
  `;
}

export function renderStatusMessage(message: string): string {
  return `<p class="status" id="status" role="status">${message}</p>`;
}

export function renderMonster(chomping = false): string {
  return `
    <div class="table" aria-label="Table">
      <div class="monster ${chomping ? 'is-chomping' : ''}" role="img" aria-label="Friendly blob monster">
        <div class="monster-eye left"></div>
        <div class="monster-eye right"></div>
        <div class="monster-mouth"></div>
        <div class="monster-body"></div>
      </div>
      <div class="table-label">The blob monster is ready for donuts.</div>
    </div>
  `;
}
