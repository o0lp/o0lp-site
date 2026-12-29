// The page wears the same four themes as the app. The choice lasts for this page only, so nothing is stored.
const picker = document.getElementById('theme-picker');
const images = document.querySelectorAll('[data-themed]');

picker.addEventListener('change', ({ target }) => {
  document.documentElement.dataset.theme = target.value;
  for (const image of images) {
    const swap = (path) => path.replace(/\/img\/(blueprint|graphite|daylight|spruce)\//, `/img/${target.value}/`);
    if (image.srcset) image.srcset = swap(image.srcset);
    if (image.src) image.src = swap(image.getAttribute('src'));
  }
});
picker.querySelector('[value=blueprint]').checked = true;
picker.hidden = false;
