import { getTopRun, isDonutHidden, isPoleDisabled } from '../game/rules';
import type { BoardState, DonutType, Pole, TopRun } from '../game/types';

export function renderBoard(
  state: BoardState,
  selectedPole: number | null,
  invalidPole: number | null = null,
): string {
  const selectedRun = selectedPole !== null ? getTopRun(state.poles[selectedPole] ?? []) : null;
  const mobileCols = state.poles.length <= 4 ? state.poles.length : Math.ceil(state.poles.length / 2);
  const style = `--capacity:${state.capacity};--cols-desktop:${state.poles.length};--cols-mobile:${mobileCols}`;

  return `
    <div class="board" id="board" role="group" aria-label="Donut poles" style="${style}">
      ${state.poles
        .map((pole, index) => renderPole(state, pole, index, index === selectedPole ? selectedRun : null, index === invalidPole))
        .join('')}
    </div>
  `;
}

function renderPole(state: BoardState, pole: Pole, index: number, liftedRun: TopRun | null, invalid: boolean): string {
  // A retired pole leaves only its grid cell behind: no pole art, no donuts, no interaction.
  if (isPoleDisabled(state, index)) {
    return '<div class="pole is-cleared" aria-hidden="true"></div>';
  }

  const liftFrom = liftedRun ? pole.length - liftedRun.count : pole.length;
  const donuts = pole
    .map((donut, slot) => renderDonut(donut, slot >= liftFrom && liftedRun !== null, !isDonutHidden(state, index, slot)))
    .join('');

  const classes = [liftedRun ? 'is-selected' : '', invalid ? 'is-invalid' : ''].filter(Boolean).join(' ');
  const classAttr = classes ? ` ${classes}` : '';

  return `
    <div class="pole${classAttr}" data-pole-index="${index}" role="button" tabindex="0" aria-label="Pole ${index + 1}">
      <div class="pole-stack">
        ${donuts}
      </div>
    </div>
  `;
}

function renderDonut(type: DonutType, lifted: boolean, visible: boolean): string {
  if (!visible) {
    const classes = ['donut', 'is-hidden', lifted ? 'is-lifted' : ''].filter(Boolean).join(' ');
    // Keep the donut silhouette so hidden stacks read as unknown donuts, not placeholders.
    return `<div class="${classes}" aria-label="Hidden donut"><svg class="donut-art" viewBox="0 0 120 48" aria-hidden="true"><use href="#donut-hidden"/></svg></div>`;
  }

  const flavor = type % 8;
  const classes = ['donut', `color-${flavor}`, lifted ? 'is-lifted' : ''].filter(Boolean).join(' ');
  return `<div class="${classes}" aria-label="Donut type ${type + 1}"><svg class="donut-art" viewBox="0 0 120 48" aria-hidden="true"><use href="#donut-${flavor}"/></svg></div>`;
}
