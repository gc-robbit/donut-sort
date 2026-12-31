import type { MoveResult, Pour } from '../game/types';

const SPRINKLE_COLORS = [
  '#ff8fb1', '#7ec8ff', '#8fd694', '#ffd166',
  '#b39ddb', '#ff9f68', '#4dd0c1', '#fff2d2',
];

/** Short wobble on the destination sugar cane after donuts land. */
export function triggerCaneWobble(board: HTMLElement, poleIndex: number): void {
  if (prefersReducedMotion()) return;
  const pole = board.querySelector<HTMLElement>(`.pole[data-pole-index="${poleIndex}"]`);
  if (!pole) return;
  pole.classList.remove('is-wobbling');
  void pole.offsetWidth;
  pole.classList.add('is-wobbling');
}

/** Remove any in-flight visual effects (e.g. when retrying or switching levels). */
export function clearTransientEffects(shell: HTMLElement): void {
  shell.querySelectorAll<HTMLElement>('.sprinkle, .donut-shadow, .donut-flying, .flying-pole')
    .forEach((el) => el.remove());
}

/** Lightweight sprinkles/crumbs emitted at a screen position; transform/opacity only. */
function sprinkleBurst(
  shell: HTMLElement,
  x: number,
  y: number,
  count = 14,
  spread = 1,
  colors: readonly string[] = SPRINKLE_COLORS,
): void {
  if (prefersReducedMotion()) return;
  for (let i = 0; i < count; i++) {
    const particle = document.createElement('span');
    particle.className = 'sprinkle';
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.background = colors[i % colors.length];
    const dx = (Math.random() * 2 - 1) * 58 * spread;
    const dy = (-18 - Math.random() * 62) * spread;
    const rot = (Math.random() * 2 - 1) * 360;
    shell.appendChild(particle);
    const animation = particle.animate(
      [
        { transform: 'translate(-50%, -50%) rotate(0deg) scale(1)', opacity: 1, offset: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.75}px), calc(-50% + ${dy}px)) rotate(${rot * 0.6}deg) scale(1)`, opacity: 0.95, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 68 * spread}px)) rotate(${rot}deg) scale(0.7)`, opacity: 0, offset: 1 },
      ],
      { duration: 460 + Math.random() * 200, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
    );
    void animation.finished.finally(() => particle.remove());
  }
}

/** Animate the moving top-run donuts from source pole to destination pole. */
export async function animatePour(
  shell: HTMLElement,
  board: HTMLElement,
  pour: Pour,
  duration = 200,
): Promise<void> {
  const sourcePole = board.querySelector<HTMLElement>(`.pole[data-pole-index="${pour.from}"]`);
  const destPole = board.querySelector<HTMLElement>(`.pole[data-pole-index="${pour.to}"]`);
  if (!sourcePole || !destPole) return;

  const moving = Array.from(sourcePole.querySelectorAll<HTMLElement>('.donut')).slice(-pour.count);
  const existingDest = Array.from(destPole.querySelectorAll<HTMLElement>('.donut'));
  const destStack = destPole.querySelector<HTMLElement>('.pole-stack');
  if (moving.length === 0 || !destStack) return;

  const shellRect = shell.getBoundingClientRect();
  const firstRect = moving[0].getBoundingClientRect();
  const donutWidth = firstRect.width;
  const donutHeight = firstRect.height;
  const gap = parseFloat(getComputedStyle(destStack).gap) || 6;
  const paddingBottom = parseFloat(getComputedStyle(destStack).paddingBottom) || 8;
  const stackRect = destStack.getBoundingClientRect();

  const targetLeft = existingDest.length > 0
    ? existingDest[0].getBoundingClientRect().left
    : stackRect.left + (stackRect.width - donutWidth) / 2;

  const baseTop = existingDest.length > 0
    ? existingDest[existingDest.length - 1].getBoundingClientRect().top - (donutHeight + gap)
    : stackRect.bottom - paddingBottom - donutHeight;

  const flights = moving.map((el, slot) => {
    const rect = el.getBoundingClientRect();
    const clone = el.cloneNode(true) as HTMLElement;
    clone.classList.remove('is-lifted');
    clone.classList.add('donut-flying');
    clone.style.left = `${rect.left - shellRect.left}px`;
    clone.style.top = `${rect.top - shellRect.top}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    shell.appendChild(clone);

    const shadow = document.createElement('span');
    shadow.className = 'donut-shadow';
    shadow.style.left = `${rect.left - shellRect.left}px`;
    shadow.style.top = `${rect.top - shellRect.top + donutHeight * 0.9}px`;
    shadow.style.width = `${rect.width * 0.8}px`;
    shell.appendChild(shadow);

    el.style.opacity = '0';
    const dx = targetLeft - rect.left;
    const dy = baseTop - slot * (donutHeight + gap) - rect.top;
    const lift = Math.min(46, 16 + Math.abs(dx) * 0.12 + slot * 3);
    const tilt = dx === 0 ? 0 : Math.sign(dx) * 6;
    const animation = clone.animate(
      [
        { transform: 'translate(0, 0) rotate(0deg) scale(1)', offset: 0 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) rotate(${tilt}deg) scale(1.04)`, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy + 3}px) rotate(0deg) scale(1.08, 0.88)`, offset: 0.88 },
        { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(1)`, offset: 1 },
      ],
      { duration, easing: 'cubic-bezier(0.25, 0.7, 0.35, 1)', fill: 'forwards' },
    );
    const shadowAnimation = shadow.animate(
      [
        { transform: `translate(0, 0) scale(1)`, opacity: 0.18, offset: 0 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45}px) scale(0.75)`, opacity: 0.06, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 0.18, offset: 1 },
      ],
      { duration, easing: 'ease-out', fill: 'forwards' },
    );
    return { clone, shadow, el, animation, shadowAnimation };
  });

  await Promise.all(flights.map((flight) => flight.animation.finished));
  flights.forEach(({ clone, shadow, el, shadowAnimation }) => {
    shadowAnimation.cancel();
    clone.remove();
    shadow.remove();
    el.style.opacity = '';
  });
}

/**
 * Animate a pole (completed stack or leftover empty sugar-cane pole) sliding/dropping
 * into the blob monster, with a chomp and crumb burst.
 */
export async function animateClear(
  shell: HTMLElement,
  board: HTMLElement,
  poleIndex: number,
  monster: HTMLElement,
  duration = 240,
  delay = 0,
): Promise<void> {
  const pole = board.querySelector<HTMLElement>(`.pole[data-pole-index="${poleIndex}"]`);
  const stack = pole?.querySelector<HTMLElement>('.pole-stack');
  if (!pole || !stack) return;

  const shellRect = shell.getBoundingClientRect();
  const stackRect = stack.getBoundingClientRect();
  const monsterRect = monster.getBoundingClientRect();

  const clone = stack.cloneNode(true) as HTMLElement;
  clone.classList.add('flying-pole');
  clone.style.left = `${stackRect.left - shellRect.left}px`;
  clone.style.top = `${stackRect.top - shellRect.top}px`;
  clone.style.width = `${stackRect.width}px`;
  clone.style.height = `${stackRect.height}px`;
  shell.appendChild(clone);

  pole.style.visibility = 'hidden';

  const dx = monsterRect.left + monsterRect.width / 2 - (stackRect.left + stackRect.width / 2);
  const dy = monsterRect.top + monsterRect.height * 0.55 - (stackRect.top + stackRect.height / 2);
  const mouthX = monsterRect.left + monsterRect.width / 2 - shellRect.left;
  const mouthY = monsterRect.top + monsterRect.height * 0.5 - shellRect.top;

  const chompTimer = window.setTimeout(() => {
    monster.classList.add('is-chomping');
    sprinkleBurst(shell, mouthX, mouthY, 12, 0.85);
  }, delay + duration * 0.45);
  const animation = clone.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1, offset: 0 },
      { transform: `translate(${dx}px, ${dy - 8}px) scale(0.5)`, opacity: 1, offset: 0.62 },
      { transform: `translate(${dx}px, ${dy + 12}px) scale(0.18)`, opacity: 0, offset: 1 },
    ],
    { duration, delay, easing: 'ease-in', fill: 'both' },
  );

  try {
    await animation.finished;
  } finally {
    window.clearTimeout(chompTimer);
    clone.remove();
    if (!shell.querySelector('.flying-pole')) {
      monster.classList.remove('is-chomping');
    }
    // Keep the source pole hidden: it was eaten, and later clear phases (e.g. leftover
    // empty poles on win) must not reveal its old stack before the final render.
  }
}

/** Win celebration: the monster leaps toward the board, gobbles the last pole/canes, then lands. */
export async function animateVictory(
  shell: HTMLElement,
  board: HTMLElement,
  monster: HTMLElement,
  result: MoveResult,
): Promise<void> {
  const boardBottom = board.getBoundingClientRect().bottom;
  const monsterTop = monster.getBoundingClientRect().top;
  const height = Math.min(180, Math.max(95, monsterTop - boardBottom + 60));

  const jump = monster.animate(
    [
      { transform: 'translateY(0) scale(1, 1)', offset: 0 },
      { transform: 'translateY(10px) scale(1.08, 0.9)', offset: 0.08 },
      { transform: `translateY(${-height}px) scale(0.94, 1.08)`, offset: 0.32 },
      { transform: `translateY(${-height}px) scale(1.02, 0.98)`, offset: 0.62 },
      { transform: 'translateY(0) scale(1.1, 0.88)', offset: 0.84 },
      { transform: 'translateY(0) scale(1, 1)', offset: 1 },
    ],
    { duration: 760, easing: 'ease-in-out' },
  );

  monster.classList.add('is-munching');
  try {
    // Let the monster reach the apex before the last pole/canes fly into its mouth.
    await new Promise((resolve) => window.setTimeout(resolve, 230));
    const clears: Promise<void>[] = [];
    for (const poleIndex of result.clearedPoles) {
      clears.push(animateClear(shell, board, poleIndex, monster, 230));
    }
    for (const [i, poleIndex] of result.eatenEmptyPoles.entries()) {
      clears.push(animateClear(shell, board, poleIndex, monster, 230, i * 35));
    }
    await Promise.all([...clears, jump.finished.catch(() => {})]);

    const shellRect = shell.getBoundingClientRect();
    const monsterRect = monster.getBoundingClientRect();
    sprinkleBurst(shell, shellRect.width / 2, shellRect.height * 0.32, 20, 1.3);
    // Small dust puff where the monster lands back on the table.
    sprinkleBurst(
      shell,
      monsterRect.left + monsterRect.width / 2 - shellRect.left,
      monsterRect.bottom - shellRect.top - 6,
      8,
      0.55,
      ['#e8d3b6', '#f6e5cb', '#d6a367'],
    );
  } finally {
    monster.classList.remove('is-munching');
  }
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
