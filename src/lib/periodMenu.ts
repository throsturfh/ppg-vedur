/** Place the period menu above the button when there is no room below. */
export function periodMenuOpensUp(
  button: { top: number; bottom: number },
  viewportHeight: number,
  menuHeight = 188,
): boolean {
  return button.bottom + 6 + menuHeight > viewportHeight - 8 && button.top > menuHeight + 8;
}
