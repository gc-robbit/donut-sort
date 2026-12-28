export type OverlayKind = 'none' | 'levels' | 'win' | 'stuck';

export interface OverlayContext {
  readonly kind: OverlayKind;
  readonly levelIds: readonly string[];
  readonly completedLevelIds: readonly string[];
  readonly unlockedIndexes: readonly boolean[];
  readonly currentLevelIndex: number;
  readonly isLastLevel: boolean;
}

export function renderOverlay(ctx: OverlayContext): string {
  if (ctx.kind === 'none') return '';

  if (ctx.kind === 'levels') {
    const items = ctx.levelIds
      .map((id, index) => {
        const unlocked = ctx.unlockedIndexes[index];
        const completed = ctx.completedLevelIds.includes(id);
        const current = index === ctx.currentLevelIndex;
        const classes = ['level-btn', completed ? 'is-completed' : '', current ? 'is-current' : '']
          .filter(Boolean)
          .join(' ');
        const label = completed ? `✓ ${index + 1}` : unlocked ? `${index + 1}` : `🔒 ${index + 1}`;
        return `<button type="button" class="${classes}" data-level-index="${index}" ${unlocked ? '' : 'disabled'} aria-label="Level ${index + 1}${completed ? ', completed' : unlocked ? '' : ', locked'}">${label}</button>`;
      })
      .join('');

    return `
      <div class="overlay" id="overlay">
        <div class="overlay-card" role="dialog" aria-modal="true" aria-label="Select level">
          <h2>Levels</h2>
          <div class="level-grid">${items}</div>
          <div class="overlay-actions">
            <button type="button" id="close-overlay-btn">Close</button>
          </div>
        </div>
      </div>
    `;
  }

  const isWin = ctx.kind === 'win';
  const title = isWin ? 'Level complete!' : 'No moves left';
  const body = isWin
    ? ctx.isLastLevel
      ? 'All levels cleared! The blob monster is full.'
      : 'The blob monster ate every donut and even the spare poles.'
    : 'There are no legal pours left. Give it another try.';

  const nextButton = isWin && !ctx.isLastLevel
    ? '<button type="button" id="next-btn" class="primary-btn">Next Level</button>'
    : '';

  return `
    <div class="overlay" id="overlay">
      <div class="overlay-card" role="dialog" aria-modal="true" aria-label="${title}">
        <h2>${title}</h2>
        <p>${body}</p>
        <div class="overlay-actions">
          ${nextButton}
          <button type="button" id="retry-overlay-btn">Retry</button>
          <button type="button" id="levels-overlay-btn">Levels</button>
        </div>
      </div>
    </div>
  `;
}
