// Adds a Copy button to each block of code, and to an output that is made to be copied.
for (const pre of document.querySelectorAll('pre:not([data-output]), pre[data-copy]')) {
  const box = document.createElement('div');
  box.className = 'code';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy';
  button.dataset.testid = 'copy-code';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent.trim());
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Press Ctrl+C';
      getSelection().selectAllChildren(pre);
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 2000);
  });
  // The box is what a language shows or hides, so that no button stays behind.
  if (pre.dataset.language) box.dataset.language = pre.dataset.language;
  pre.replaceWith(box);
  box.append(pre, button);
}
