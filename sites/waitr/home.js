// Draws the two timelines. The condition is checked at the start and then once per interval, as Waitr does.
const field = id => document.getElementById(id);
const seconds = ms => `${+(ms / 1000).toFixed(1)} s`;

function mark(track, className, from, width) {
  const line = document.createElement('i');
  line.className = className;
  line.style.left = `${from}%`;
  if (width !== undefined) line.style.width = `${width}%`;
  track.append(line);
}

function draw() {
  const ready = field('ready').value * 1000;
  const timeout = field('timeout').value * 1000;
  const interval = Number(field('interval').value);
  field('ready-out').textContent = seconds(ready);
  field('timeout-out').textContent = seconds(timeout);
  field('interval-out').textContent = `${interval} ms`;

  const scale = 100 / (Math.max(ready, timeout) * 1.04);
  const waitr = field('waitr-track');
  const sleep = field('sleep-track');
  waitr.replaceChildren();
  sleep.replaceChildren();

  let checks = 0;
  let passedAt = null;
  for (let time = 0; time < timeout && passedAt === null; time += interval) {
    checks++;
    mark(waitr, '', time * scale);
    if (time >= ready) passedAt = time;
  }
  mark(waitr, 'fill', 0, (passedAt ?? timeout) * scale);
  waitr.prepend(waitr.lastChild);
  mark(waitr, 'ready', ready * scale);
  mark(sleep, 'bar', 0, timeout * scale);
  mark(sleep, 'ready', ready * scale);

  field('waitr-result').textContent = passedAt === null
    ? `TimeoutException: Timed out after 00:00:${String(timeout / 1000).padStart(2, '0')} waiting for order 42 to ship (attempts: ${checks}).`
    : `Passes after ${seconds(passedAt)}, on check ${checks}.`;
  field('sleep-result').textContent = timeout < ready
    ? `Fails after ${seconds(timeout)}, and does not say why.`
    : `Passes after ${seconds(timeout)}. ${seconds(timeout - ready)} were wasted.`;
}

field('wait-form').addEventListener('input', draw);
draw();
