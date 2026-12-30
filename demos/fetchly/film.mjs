/** Counts the answer's headers instead of listing them. The film would only show the ones that the server's host adds. */
function shorten(lines) {
  const kept = [];
  let headers = 0;
  for (const line of lines) {
    if (/^< [\w-]+: /.test(line)) { headers++; continue; }
    if (headers) { kept.push(`… ${headers} headers of the answer`); headers = 0; }
    if (!/^[<>]\s*$/.test(line)) kept.push(line);
  }
  return kept;
}

export default {
  file: 'ProductTests.cs',
  packages: ['Fetchly'],
  theme: {
    fonts: { 'Gabarito:800': 'sites/fetchly/fonts/gabarito-800.woff2', Mono: 'sites/fetchly/fonts/mono-400.woff2' },
    colors: {
      back: '#a9dcff', ink: '#142f55', round: '12px', caption: '800 29px/1.1 Gabarito', 'caption-phone': '800 23px/1.1 Gabarito', mono: 'Mono',
      code: '#142f55', terminal: '#0c2140', 'code-ink': '#fff', 'code-key': '#dcf23c', 'code-text': '#ffc799', 'code-note': '#a9bdd6', 'code-name': '#a9dcff',
      hot: '#ff8a3c', fine: '#5fbf4a', 'bad-text': '#ffa36b', 'good-text': '#a5e58f',
    },
  },
  async play(film) {
    const { 1: works, 2: fails } = film.results;
    film.chapter('Write the request');
    await film.say('Say what to send');
    await film.type('1', 4);
    await film.hold(0.8);

    film.chapter('Get typed data back');
    await film.move({ split: 0.4, phoneSplit: 0.38 });
    await film.command('dotnet test');
    await film.hold(0.8);
    await film.print(works.lines);
    await film.say('The answer comes back as your own type');
    film.mark({ code: ['ExecuteAsync<Product>'], as: 'good' });
    await film.hold(1.5);
    film.mark({ code: ['result.Data!.Name'], as: 'good' });
    await film.hold(1.7);
    film.mark({});

    film.chapter('Send something wrong');
    await film.say('What if the price is wrong?');
    await film.move({ split: 0, phoneSplit: 0 });
    await film.type('2', 2);
    await film.hold(0.7);

    film.chapter('See the whole exchange');
    await film.move({ split: 0.51, phoneSplit: 0.75 });
    await film.command('dotnet test');
    await film.hold(0.8);
    const report = shorten(fails.lines);
    await film.print(report);
    await film.say('The failure is a finished bug report');
    film.mark({ output: ['Actual result', '422 Unprocessable'] });
    await film.hold(1.6);
    await film.say('With a command that sends it again');
    film.mark({ code: ['price = -9'], output: ['curl ', '--data-raw'] });
    await film.hold(2);
    await film.say('What came back, and why');
    film.mark({ output: ['Too small'] });
    await film.hold(2.2);
    await film.say('And your token stays secret');
    film.mark({ code: ['WithBearerToken'], output: ['[REDACTED]'], as: 'good' });
    await film.poster();
    await film.hold(2);
    film.mark({});

    film.chapter('Paste it as a bug');
    await film.say('Paste it. There is nothing to edit.');
    await film.paste(report);
    await film.hold(2);
  },
};
