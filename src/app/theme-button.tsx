"use client";

// The shape of the new page while it flows in. Its lower edge is a wave.
// At 0 the wave is above the page, and at 1 it is below the page
function water(progress: number) {
  const wave = Array.from({ length: 41 }, (_, i) => {
    const ripple = 4 * Math.sin(i / 3 + progress * 9);
    return `${i * 2.5}% ${progress * 110 - 5 + ripple}%`;
  });
  return `polygon(0% -10%, ${wave.join(", ")}, 100% -10%)`;
}

// Switches between day and night, and remembers the choice in this browser
function changeTheme() {
  const night = document.documentElement.classList.toggle("dark");
  localStorage.setItem("theme", night ? "dark" : "light");
}

export function ThemeButton() {
  async function flow() {
    const noMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || noMotion) return changeTheme();

    try {
      // The browser keeps a picture of the old page, and the new page flows over it
      await document.startViewTransition(changeTheme).ready;
      document.documentElement.animate(
        { clipPath: [0, 0.2, 0.4, 0.6, 0.8, 1].map(water) },
        {
          duration: 1100,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    } catch {
      // A quick second click stops the first flow. The colours still change
    }
  }

  return (
    <button
      onClick={flow}
      aria-label="Change between day and night colours"
      className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink bg-white text-lg transition-transform hover:rotate-12"
    >
      <span className="dark:hidden">🌙</span>
      <span className="hidden dark:inline">☀️</span>
    </button>
  );
}