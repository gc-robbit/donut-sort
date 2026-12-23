import { getTopRun } from '../game/rules';
import type { BoardState, DonutType, Pole, TopRun } from '../game/types';

export function renderBoard(state: BoardState, selectedPole: number | null): string {
  const selectedRun = selectedPole !== null ? getTopRun(state.poles[selectedPole] ?? []) : null;

  return `
    <div class="board" id="board" role="group" aria-label="Donut poles">
      ${state.poles
        .map((pole, index) => renderPole(pole, index, index === selectedPole ? selectedRun : null))
        .join('')}
    </div>
  `;
}

function renderPole(pole: Pole, index: number, liftedRun: TopRun | null): string {
  const liftFrom = liftedRun ? pole.length - liftedRun.count : pole.length;
  const donuts = pole
    .map((donut, slot) => renderDonut(donut, slot >= liftFrom && liftedRun !== null))
    .join('');

  const selectedClass = liftedRun ? ' is-selected' : '';

  return `
    <div class="pole${selectedClass}" data-pole-index="${index}" role="button" tabindex="0" aria-label="Pole ${index + 1}">
      <div class="pole-label">Pole ${index + 1}</div>
      <div class="pole-stack">
        ${donuts}
      </div>
    </div>
  `;
}

function renderDonut(type: DonutType, lifted: boolean): string {
  const classes = ['donut', `color-${type % 8}`, lifted ? 'is-lifted' : ''].filter(Boolean).join(' ');
  return `<div class="${classes}" aria-label="Donut type ${type + 1}"></div>`;
}
