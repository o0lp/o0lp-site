import { trailers } from "/trailers.js";

const $ = (id) => document.getElementById(id);

function play({ id, title }) {
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
  frame.title = title;
  frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allowFullscreen = true;
  $("screen").replaceChildren(frame);
  $("trailer").scrollIntoView();
  frame.focus({ preventScroll: true });
}

const [newest, ...older] = trailers;
if (newest) {
  $("no-trailer").hidden = true;
  $("play").hidden = false;
  $("play").addEventListener("click", () => play(newest));
}
if (older.length) {
  $("more-trailers").hidden = false;
  $("more-trailers").querySelector("ul").append(
    ...older.map((trailer) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiet";
      button.textContent = trailer.title;
      button.dataset.testid = `trailer-${trailer.id}`;
      button.addEventListener("click", () => play(trailer));
      item.append(button);
      return item;
    }),
  );
}
