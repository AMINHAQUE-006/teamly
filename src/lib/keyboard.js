export function isKeyboardShortcut(event, key) {
  const target = event.target;
  return (
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.repeat &&
    !event.altKey &&
    !event.shiftKey &&
    (event.metaKey || event.ctrlKey) &&
    event.key.toLowerCase() === key &&
    !(target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.closest("input, textarea, select, [role='textbox']")))
  );
}
