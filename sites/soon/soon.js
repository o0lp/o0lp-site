import { trailers } from "/trailers.js";

const $ = (id) => document.getElementById(id);
const stage = document.querySelector(".house");
const set = document.querySelector(".set");
const reply = $("reply");
const still = matchMedia("(prefers-reduced-motion: reduce)");

const cloths = ["#b3172f", "#0e6f78", "#c7801c", "#5d3a8c", "#b8446a", "#2c5fa8"];
const replies = [
  "Another curtain. We’re thorough.",
  "Also a curtain.",
  "This one is mostly here for the colour.",
  "We bought these in bulk.",
  "You’re persistent. We like that.",
  "It’s curtains all the way back.",
];
let peeks = 0;

function hang() {
  set.style.setProperty("--front", cloths[peeks % cloths.length]);
  set.style.setProperty("--behind", cloths[(peeks + 1) % cloths.length]);
}

// Resolves once the curtains are off the stage.
function draw() {
  stage.classList.add("open");
  return new Promise((done) => setTimeout(done, still.matches ? 0 : 1300));
}

$("peek").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  if (button.getAttribute("aria-disabled") === "true") return;
  button.setAttribute("aria-disabled", "true");
  reply.textContent = "";
  await draw();
  // The curtain behind takes the front one's place, and a new one hangs behind it.
  reply.textContent = replies[peeks % replies.length];
  peeks += 1;
  hang();
  stage.classList.remove("open");
  button.removeAttribute("aria-disabled");
});

function play({ id, title }) {
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
  frame.title = title;
  frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allowFullscreen = true;
  $("screen").replaceChildren(frame);
  $("screen").hidden = false;
  $("play").hidden = true;
  stage.classList.add("showing");
  stage.scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
  draw();
  frame.focus({ preventScroll: true });
}

const [newest, ...older] = trailers;
if (newest) {
  $("play").hidden = false;
  $("play").addEventListener("click", () => play(newest));
  $("trailer-note").hidden = true;
} else {
  $("peek").hidden = false;
}
if (older.length) {
  $("more-trailers").hidden = false;
  $("more-trailers").querySelector("ul").append(
    ...older.map((trailer) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = trailer.title;
      button.dataset.testid = `trailer-${trailer.id}`;
      button.addEventListener("click", () => play(trailer));
      item.append(button);
      return item;
    }),
  );
}
