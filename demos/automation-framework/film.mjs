export default {
  file: 'TicketTests.cs',
  label: 'One browser test checks four rules of a ticket shop that has bugs on purpose. The browser fills in the form for each rule. All four checks fail, and one report lists each with its line, the expected price and the price on the page. The report is pasted into a bug tracker as it is. Then the test runs against the fixed shop and passes.',
  packages: ['Softly.Automation.NUnit', 'Softly.Automation.Playwright'],
  theme: {
    fonts: { 'Geist:600': 'demos/automation-framework/fonts/geist.woff2', Mono: 'demos/automation-framework/fonts/geist-mono.woff2' },
    colors: {
      back: '#e3e5e7', ink: '#1b1d1f', round: '6px', caption: '600 28px/1.1 Geist', 'caption-phone': '600 22px/1.1 Geist', mono: 'Mono',
      code: '#1b1d1f', terminal: '#0c0d0e', 'code-ink': '#fff', 'code-key': '#ff9a66', 'code-text': '#ffd9a8', 'code-note': '#a8aeb3', 'code-name': '#c9d6e2',
      hot: '#ff4f00', fine: '#3fa66a', 'bad-text': '#ff8a52', 'good-text': '#7fd8a0',
    },
  },
  async play(film) {
    const { 1: bugs, 2: fixed } = film.results;
    const address = 'testersplayground.com/practice/bug-hunt';
    // The page object makes a picture at the start and after each of the four actions of a price.
    const watch = async (pictures, marks, pause) => {
      film.show(pictures[0], address);
      await film.move({ browser: 1 });
      await film.hold(0.4);
      for (const [index, mark] of marks.entries()) {
        film.mark({ code: [mark] });
        for (let step = 1; step <= 4; step++) { film.show(pictures[index * 4 + step]); await film.hold(step === 4 ? pause : pause / 3); }
      }
      film.mark({});
    };
    const rules = ['age: 13', 'tickets: 10', 'tickets: 0', 'code: "welcome"'];

    film.chapter('Write a browser test');
    await film.say('A ticket shop with bugs, and one test');
    await film.type('1', 3);
    await film.hold(0.8);

    film.chapter('Watch it run');
    await film.move({ split: 0.42, phoneSplit: 0.62 });
    await film.command('dotnet test');
    await film.say('It checks each rule in a real browser');
    await watch(bugs.pictures, rules, 0.8);
    await film.move({ browser: 0 });

    film.chapter('Four bugs in one report');
    await film.print(bugs.lines);
    await film.say('One run, and all four bugs are in the report');
    for (const [index, rule] of rules.entries()) {
      film.mark({ code: [rule], output: [`Failure ${index + 1} of 4`, 'Checked at'] });
      if (index === 1) await film.poster();
      await film.hold(1.3);
    }
    film.mark({});

    film.chapter('Paste it as a bug');
    await film.say('Paste it. There is nothing to edit.');
    await film.paste(bugs.lines);
    await film.hold(1.4);
    await film.move({ browser: 0 });

    film.chapter('Test the fixed version');
    await film.say('Now test the fixed shop');
    await film.move({ split: 0, phoneSplit: 0 });
    await film.type('2', 1);
    await film.hold(0.5);
    await film.move({ split: 0.42, phoneSplit: 0.4 });
    await film.command('dotnet test');
    await watch(fixed.pictures, rules, 0.36);
    await film.move({ browser: 0 });
    await film.print(fixed.lines);
    film.mark({ output: ['Passed!'], as: 'good' });
    await film.say('All four rules hold');
    await film.hold(2.6);
  },
};
