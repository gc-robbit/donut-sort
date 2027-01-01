export type OverlayKind = 'none' | 'levels' | 'howto' | 'win' | 'stuck';

/** Level buttons are rendered one chapter page at a time to stay light at scale. */
export const LEVELS_PER_PAGE = 50;

export interface OverlayContext {
  readonly kind: OverlayKind;
  readonly levelIds: readonly string[];
  readonly completedLevelIds: readonly string[];
  readonly isUnlocked: (index: number) => boolean;
  readonly currentLevelIndex: number;
  readonly isLastLevel: boolean;
  readonly levelPage?: number;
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
            <li>Some donuts start hidden and stay revealed once you see them.</li>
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
    const total = ctx.levelIds.length;
    const pageCount = Math.max(1, Math.ceil(total / LEVELS_PER_PAGE));
    const page = Math.min(Math.max(0, Math.floor(ctx.levelPage ?? 0)), pageCount - 1);
    const start = page * LEVELS_PER_PAGE;
    const end = Math.min(start + LEVELS_PER_PAGE, total);
    const completed = new Set(ctx.completedLevelIds);
    const completedCount = ctx.levelIds.reduce((sum, id) => sum + (completed.has(id) ? 1 : 0), 0);

    const items: string[] = [];
    for (let index = start; index < end; index++) {
      const id = ctx.levelIds[index];
      const unlocked = ctx.isUnlocked(index);
      const isCompleted = completed.has(id);
      const current = index === ctx.currentLevelIndex;
      const classes = ['level-btn', isCompleted ? 'is-completed' : '', current ? 'is-current' : '']
        .filter(Boolean)
        .join(' ');
      const label = isCompleted ? `✓ ${index + 1}` : unlocked ? `${index + 1}` : `🔒 ${index + 1}`;
      items.push(`<button type="button" class="${classes}" data-level-index="${index}" ${unlocked ? '' : 'disabled'} aria-label="Level ${index + 1}${isCompleted ? ', completed' : unlocked ? '' : ', locked'}">${label}</button>`);
    }

    const pages = pageCount > 1
      ? `<div class="level-pager">
          <button type="button" id="levels-prev-btn" class="pager-btn" aria-label="Previous levels" title="Previous levels" ${page === 0 ? 'disabled' : ''}>‹</button>
          <span class="level-page-label">Page ${page + 1} / ${pageCount}</span>
          <button type="button" id="levels-next-btn" class="pager-btn" aria-label="Next levels" title="Next levels" ${page === pageCount - 1 ? 'disabled' : ''}>›</button>
        </div>`
      : '';

    return `
      <div class="overlay" id="overlay">
        <div class="overlay-card levels-card" role="dialog" aria-modal="true" aria-label="Select level">
          <div class="levels-header">
            <h2>Levels</h2>
            <p class="levels-progress">${completedCount} / ${total} complete</p>
          </div>
          <div class="level-grid-scroll" id="levels-grid">
            <div class="level-grid">${items.join('')}</div>
          </div>
          ${pages}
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
