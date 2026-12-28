// Plays the demo videos that scripts/demo.mjs puts into a page.
// Cloudflare's static files don't answer requests for a part of a file, and Safari plays no video without that. So a
// video is fetched as a whole and played from memory. Nothing is fetched before a visitor plays it or it starts by itself.
const phone = matchMedia('(max-width: 620px)');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;

for (const demo of document.querySelectorAll('[data-demo]')) {
  const video = demo.querySelector('video');
  const cover = demo.querySelector('[data-play]');
  const chapters = [...demo.querySelectorAll('[data-at]')];
  const file = `/video/${demo.dataset.demo}${phone.matches ? '-phone' : ''}`;
  let loading;

  video.controls = false;
  video.poster = `${file}.webp`;
  cover.hidden = false;

  const load = () => loading ??= (async () => {
    const type = video.canPlayType('video/webm; codecs="av01.0.08M.08"') ? 'webm' : 'mp4';
    const answer = await fetch(`${file}.${type}`);
    if (!answer.ok) throw new Error(`The demo answered ${answer.status}.`);
    video.src = URL.createObjectURL(await answer.blob());
    await new Promise((resolve, reject) => { video.onloadedmetadata = resolve; video.onerror = () => reject(video.error); });
  })();

  const play = async (from) => {
    demo.dataset.state = 'loading';
    try {
      await load();
      if (from !== undefined) video.currentTime = from;
      else if (video.ended) video.currentTime = 0;
      video.controls = true;
      cover.hidden = true;
      await video.play();
    } catch (problem) {
      // Another click can stop a start that was still under way. That is not a failure.
      if (problem?.name === 'AbortError') return;
      loading = undefined;
      cover.hidden = false;
      demo.dataset.state = 'failed';
    }
  };

  cover.addEventListener('click', async () => {
    await play();
    if (cover.hidden) video.focus({ preventScroll: true });
  });
  for (const chapter of chapters) chapter.addEventListener('click', () => play(Number(chapter.dataset.at)));

  video.addEventListener('play', () => {
    demo.dataset.state = 'playing';
    // One video at a time.
    for (const other of document.querySelectorAll('[data-demo] video')) if (other !== video) other.pause();
  });
  video.addEventListener('pause', () => { demo.dataset.state = 'paused'; });
  video.addEventListener('ended', () => {
    demo.dataset.state = 'ended';
    cover.querySelector('span').textContent = 'Watch again';
    cover.hidden = false;
  });
  const follow = () => {
    const now = video.currentTime + 0.05;
    chapters.forEach((chapter, index) => {
      const start = Number(chapter.dataset.at);
      const end = Number(chapters[index + 1]?.dataset.at ?? video.duration);
      chapter.toggleAttribute('aria-current', now >= start && now < end || (video.ended && index === chapters.length - 1));
      chapter.style.setProperty('--done', Math.min(1, Math.max(0, (now - start) / (end - start))));
    });
  };
  video.addEventListener('timeupdate', follow);
  video.addEventListener('seeked', follow);

  // The first demo starts by itself, without sound and once. On a phone it would cost data that nobody asked for.
  if ('autoplay' in demo.dataset && !calm && !phone.matches) {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (!loading) play();
    }, { threshold: 0.4 });
    seen.observe(video);
  }
}
