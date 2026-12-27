// Shows what Fetchly would do with a path parameter and a status code. Nothing is sent.
const at = id => document.getElementById(id);
const REASONS = { 200: 'OK', 201: 'Created', 404: 'NotFound', 500: 'InternalServerError' };
// Uri.EscapeDataString in .NET also escapes the characters that encodeURIComponent leaves alone.
const escape = text => encodeURIComponent(text).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/** The dark fur on the dog's back, which reaches `drop` down its side. */
const saddle = (end, drop) => `M140 92H${end - 118}C${end - 122} ${92 + drop * 0.55} ${end - 150} ${92 + drop} ${end - 190} ${92 + drop}H200C166 ${92 + drop} 144 ${92 + drop * 0.6} 140 92z`;

function draw() {
  const id = at('user').value.toWellFormed();
  const status = at('status').value;
  // Fetchly refuses these, because each would silently call a different address.
  const refused = ['', '.', '..'].includes(id);
  const success = status < 300;
  const text = refused ? 'InvalidOperationException' : `GET /users/${escape(id)}/orders`;

  at('route').textContent = text;
  // The dog is as long as the request.
  const length = Math.max(420, at('route').getComputedTextLength() + 190);
  at('body').setAttribute('width', length + 8);
  at('saddle-edge').setAttribute('d', saddle(84 + length, 48));
  at('saddle').setAttribute('d', saddle(84 + length, 34));
  at('front').setAttribute('transform', `translate(${84 + length} 0)`);
  at('route').setAttribute('x', 84 + (length - 50) / 2);
  at('dog').setAttribute('viewBox', `0 -76 ${length + 290} 344`);
  at('ball').textContent = refused ? '?' : status;

  at('code').textContent = `var request = new ServiceRequest
{
    BaseUrl = "https://example.test/",
    Route = "users/{id}/orders"
};
request.PathParams["id"] = "${id.replace(/[\\"]/g, '\\$&')}";
using var response = await request.ExecuteAsync();`;
  at('uri').textContent = refused ? 'nothing was sent' : `https://example.test/users/${escape(id)}/orders`;
  at('code-out').textContent = refused ? 'none' : REASONS[status];
  at('success').textContent = refused ? 'none' : String(success);
  at('ensure').textContent = refused ? 'is never reached' : success ? 'returns the response' : 'throws HttpRequestException';
}

at('throw').addEventListener('input', draw);
at('throw').addEventListener('submit', event => event.preventDefault());
document.fonts.ready.then(draw);
