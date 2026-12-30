export default {
  file: 'ReportTests.cs',
  packages: ['Waitr'],
  theme: {
    fonts: { Abril: 'sites/waitr/fonts/abril-400.woff2', Mono: 'sites/waitr/fonts/mono-400.woff2' },
    colors: {
      back: '#fff', ink: '#0e0e0e', round: '0', caption: '400 29px/1.1 Abril', 'caption-phone': '400 23px/1.1 Abril', mono: 'Mono',
      code: '#0e0e0e', terminal: '#262626', 'code-ink': '#fff', 'code-key': '#ff8f9a', 'code-text': '#ffd9dd', 'code-note': '#b0b0b0', 'code-name': '#fff',
      hot: '#d62839', fine: '#4f9d69', 'bad-text': '#ff8f9a', 'good-text': '#8fdcaa',
    },
  },
  async play(film) {
    const { 1: sleep, 2: wait, 3: late } = film.results;
    film.chapter('A fixed sleep');
    film.open('1');
    await film.say('The report takes about two seconds');
    await film.hold(1.8);
    film.mark({ code: ['Thread.Sleep'] });
    await film.say('The test sleeps for ten, to be safe');
    await film.hold(1.4);
    film.mark({});
    await film.move({ split: 0.4, phoneSplit: 0.4 });
    await film.command('dotnet test');
    await film.clock(sleep.seconds, 4);
    await film.print(sleep.lines);
    await film.hold(1.6);
    film.hideClock();

    film.chapter('Wait for the report');
    await film.say('Wait for the report instead');
    await film.move({ split: 0, phoneSplit: 0 });
    await film.type('2', 3);
    await film.hold(0.8);
    await film.move({ split: 0.4, phoneSplit: 0.4 });
    await film.command('dotnet test');
    await film.clock(wait.seconds);
    await film.print(wait.lines);
    await film.say('It goes on as soon as the report is ready');
    film.mark({ output: ['Passed!'], as: 'good' });
    await film.hold(2.4);
    film.mark({});
    film.hideClock();

    film.chapter('When it takes too long');
    await film.say('And if it takes too long?');
    await film.move({ split: 0, phoneSplit: 0 });
    await film.type('3', 3);
    await film.hold(0.8);
    await film.move({ split: 0.42, phoneSplit: 0.52 });
    await film.command('dotnet test');
    await film.clock(late.seconds);
    await film.print(late.lines);
    await film.say('The failure is a finished bug report');
    film.mark({ code: ['Description'], output: ['Timed out waiting'] });
    await film.hold(1.8);
    await film.say('It shows the last answer: still running');
    film.mark({ code: ['UntilValueAsync'], output: ['Last value', 'running'] });
    await film.poster();
    await film.hold(2.2);
    film.mark({});

    film.hideClock();
    film.chapter('Paste it as a bug');
    await film.say('Paste it. There is nothing to edit.');
    await film.paste(late.lines);
    await film.hold(2);
  },
};
