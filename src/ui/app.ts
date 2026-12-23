type DemoPole = number[];

const demoPoles: DemoPole[] = [
  [0, 1, 2, 0],
  [1, 2, 0, 1],
  [2, 0, 1, 2],
  [],
];

export function mountApp(root: HTMLDivElement): void {
  root.innerHTML = `
    <main class="app">
      <header class="hud">
        <div class="title-wrap">
          <h1>Donut Sort</h1>
          <p>Prototype scaffold — tap-to-pour puzzle coming next</p>
        </div>
        <div class="controls">
          <button type="button" id="retry-btn">Retry</button>
          <button type="button" id="levels-btn">Levels</button>
        </div>
      </header>

      <section class="game-shell" aria-label="Game board">
        <p class="status" id="status">Scaffold ready. Game rules will be wired in next.</p>
        <div class="board" id="board" aria-label="Donut poles">
          ${demoPoles.map((pole, index) => renderPole(pole, index)).join('')}
        </div>

        <div class="table" aria-label="Table">
          <div class="monster" role="img" aria-label="Friendly blob monster placeholder">
            <div class="monster-eye left"></div>
            <div class="monster-eye right"></div>
            <div class="monster-mouth"></div>
            <div class="monster-body"></div>
          </div>
          <div class="table-label">Blob monster placeholder (SVG/CSS) — ready to chomp later</div>
        </div>
      </section>
    </main>
  `;

  const status = root.querySelector<HTMLParagraphElement>('#status');
  root.querySelector<HTMLButtonElement>('#retry-btn')?.addEventListener('click', () => {
    if (status) status.textContent = 'Retry will reset the current level (not wired yet).';
  });
  root.querySelector<HTMLButtonElement>('#levels-btn')?.addEventListener('click', () => {
    if (status) status.textContent = 'Level select will appear here (not wired yet).';
  });
}

function renderPole(pole: DemoPole, index: number): string {
  const donuts = pole
    .map((color) => `<div class="donut color-${color}" aria-label="Donut color ${color + 1}"></div>`)
    .join('');

  return `
    <div class="pole" data-pole-index="${index}">
      <div class="pole-label">Pole ${index + 1}</div>
      <div class="pole-stack">
        ${donuts}
      </div>
    </div>
  `;
}
