export type OverlayKind = 'none' | 'levels' | 'howto' | 'win' | 'stuck';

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

  if (ctx.kind === 'howto') {
    return `
      <div class="overlay" id="overlay">
        <div class="overlay-card" role="dialog" aria-modal="true" aria-label="How to play">
          <h2>How to play</h2>
          <ul class="howto-list">
            <li>Tap a pole with donuts, then tap another pole to pour its top run of same-color donuts.</li>
            <li>Each pole holds 4 donuts. If only some fit, the rest stay on the original pole.</li>
            <li>Fill a pole with 4 of the same donut and the blob monster eats it — that pole is gone for good.</li>
            <li>Some donuts start hidden as <strong>?</strong> and stay revealed once you see them.</li>
            <li>No undo: if no legal pours remain, press Retry.</li>
          </ul>
          <div class="overlay-actions">
            <button type="button" id="close-overlay-btn" class="primary-btn">Got it</button>
          </div>
        </div>
      </div>
    `;
  }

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
  const title = isWin ? (ctx.isLastLevel ? 'All levels cleared!' : 'Level complete!') : 'No moves left';
  const body = isWin ? '' : '<p>There are no legal pours left. Give it another try.</p>';

  const nextButton = isWin && !ctx.isLastLevel
    ? '<button type="button" id="next-btn" class="primary-btn">Next Level</button>'
    : '';

  return `
    <div class="overlay" id="overlay">
      <div class="overlay-card" role="dialog" aria-modal="true" aria-label="${title}">
        <h2>${title}</h2>
        ${body}
        <div class="overlay-actions">
          ${nextButton}
          <button type="button" id="retry-overlay-btn">Retry</button>
          <button type="button" id="levels-overlay-btn">Levels</button>
        </div>
      </div>
    </div>
  `;
}
