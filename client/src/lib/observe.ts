export function attachUIObservers() {
  document.addEventListener("click", (e) => {
    const el = e.target as HTMLElement;
    const top = document.elementFromPoint(e.clientX, e.clientY);
    if (top && top !== el) {
      // Warn if some overlay is intercepting clicks
      console.warn("Click overlay mismatch:", { clicked: el.tagName, top: top.tagName, topClasses: top.className });
    }
  }, true);
}