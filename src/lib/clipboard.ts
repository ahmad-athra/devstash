// Copies text that is still loading (e.g. fetched on click).
// ClipboardItem with a promise keeps the click's user activation while the text loads, which
// Safari requires; other browsers fall back to writeText once the text has arrived.
export async function copyTextWhenReady(text: Promise<string>): Promise<void> {
  const clipboard = navigator.clipboard;
  if (typeof ClipboardItem !== 'undefined' && typeof clipboard.write === 'function') {
    const blob = text.then((t) => new Blob([t], { type: 'text/plain' }));
    try {
      await clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
      return;
    } catch {
      // A failed load surfaces as-is here; only clipboard API failures fall back to writeText
      await text;
    }
  }
  await clipboard.writeText(await text);
}
