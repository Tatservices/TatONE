export function attachUIObservers() {
  console.log("🔍 Client observability initialized");
  
  document.addEventListener("click", (e) => {
    const el = e.target as HTMLElement;
    const top = document.elementFromPoint(e.clientX, e.clientY);
    if (top && top !== el) {
      // Warn if some overlay is intercepting clicks
      console.warn("⚠️ Click overlay mismatch:", { 
        clicked: el.tagName, 
        top: top.tagName, 
        topClasses: top.className,
        clickedClasses: el.className 
      });
    }
  }, true);

  // Detect unresponsive buttons
  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.tagName === "BUTTON" || target.closest("button")) {
      const button = target.tagName === "BUTTON" ? target as HTMLButtonElement : target.closest("button")! as HTMLButtonElement;
      
      // Check if button appears disabled or unresponsive
      if (button.disabled || button.getAttribute("aria-disabled") === "true") {
        console.warn("🚫 Click on disabled button:", {
          button: button.textContent?.trim(),
          classes: button.className,
          disabled: button.disabled
        });
      }
      
      // Add temporary visual feedback to confirm click registration
      const originalStyle = button.style.transform;
      button.style.transform = "scale(0.98)";
      setTimeout(() => {
        button.style.transform = originalStyle;
      }, 100);
    }
  }, true);
}