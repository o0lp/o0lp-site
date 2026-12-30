export default {
  file: 'ProductTests.cs',
  packages: ['Softly.NUnit'],
  theme: {
    fonts: { 'Nunito:900': 'sites/softly/fonts/nunito-900.woff2', Mono: 'sites/softly/fonts/mono-400.woff2' },
    colors: {
      back: '#ffc6d0', ink: '#0b1f52', round: '20px', caption: '900 27px/1.1 Nunito', 'caption-phone': '900 22px/1.1 Nunito', mono: 'Mono',
      code: '#0b1f52', terminal: '#071538', 'code-ink': '#fff', 'code-key': '#ffb3c0', 'code-text': '#8ee6a8', 'code-note': '#a9b6dc', 'code-name': '#ffd08a',
      hot: '#ff7a1f', fine: '#44bf6c', 'bad-text': '#ff9a5a', 'good-text': '#6fdc93',
    },
  },
  async play(film) {
    const { 1: usual, 2: soft } = film.results;
    film.chapter('Usual asserts');
    film.open('1');
    await film.say('Three of these checks don’t hold');
    await film.hold(1.6);
    await film.move({ split: 0.46, phoneSplit: 0.45 });
    await film.command('dotnet test');
    await film.hold(0.6);
    await film.print(usual.lines, 1);
    await film.say('A usual assert stops at the first one');
    film.mark({ code: ['bag.Price'], output: ['bag.Price', 'But was'] });
    await film.hold(2.6);
    film.mark({});

    film.chapter('Switch to Softly');
    await film.say('Say the same with Softly');
    await film.move({ split: 0, phoneSplit: 0 });
    await film.type('2');
    await film.hold(0.8);

    film.chapter('Every failure in one run');
    await film.move({ split: 0.46, phoneSplit: 0.62 });
    await film.command('dotnet test');
    await film.hold(0.6);
    await film.print(soft.lines, 1);
    await film.say('One run finds all three');
    await film.hold(1);
    film.mark({ code: ['bag.Price'], output: ['Failure 1 of 3', 'Checked at'] });
    await film.hold(1.6);
    film.mark({ code: ['bag.Stock'], output: ['Failure 2 of 3', 'Checked at'] });
    await film.poster();
    await film.hold(1.6);
    film.mark({ code: ['bag.Category'], output: ['Failure 3 of 3', 'Checked at'] });
    await film.hold(1.8);
    film.mark({});

    film.chapter('Paste it as a bug');
    await film.say('And the failure is a finished bug report');
    await film.paste(soft.lines);
    await film.say('Paste it. There is nothing to edit.');
    await film.hold(2.4);
  },
};
