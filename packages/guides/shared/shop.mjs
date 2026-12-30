// The small shop that the examples in the guides talk to. Every language uses this same one, so that all examples show the same thing.
import { createServer } from 'node:http';

const json = (response, status, body, headers = {}) => {
  response.writeHead(status, { 'content-type': 'application/json', ...headers });
  response.end(body === undefined ? undefined : JSON.stringify(body));
};
const problem = (response, status, title, more) => json(response, status, { title, status, ...more });
const read = async request => {
  const parts = [];
  for await (const part of request) parts.push(part);
  return Buffer.concat(parts);
};

/** Starts the shop on a free port and returns its address and a way to stop it. */
export async function startShop(port = 0) {
  const orders = new Map([[42, { id: 42, status: 'paid', total: 10, currency: 'EUR', items: ['tea', 'cup', 'spoon'] }]]);
  const files = new Map();
  const starts = new Map();
  let next = 100;

  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://shop');
    const body = await read(request);
    const [, area, id, action] = url.pathname.split('/');
    const at = `${request.method} /${area}`;

    if (at === 'POST /login') {
      const { user, password } = JSON.parse(body);
      return password === 'correct' ? json(response, 200, { token: `token-of-${user}` }) : problem(response, 401, 'Wrong user name or password');
    }
    if (at === 'GET /me') {
      const user = request.headers.authorization?.match(/^Bearer token-of-(\w+)$/)?.[1];
      return user ? json(response, 200, { name: user }) : problem(response, 401, 'Sign in first', undefined);
    }
    if (at === 'POST /orders' && action === 'ship') {
      const order = orders.get(Number(id));
      setTimeout(() => { order.status = 'shipped'; }, 300);
      return json(response, 202, { status: 'packing' });
    }
    if (at === 'POST /orders') {
      const { items, currency = 'EUR' } = JSON.parse(body);
      if (!items?.length) return problem(response, 400, 'An order needs at least one item', { field: 'items' });
      const order = { id: next++, status: 'open', total: items.length * 5, currency, items };
      orders.set(order.id, order);
      return json(response, 201, order, { location: `/orders/${order.id}` });
    }
    if (at === 'GET /orders' && id) {
      return orders.has(Number(id)) ? json(response, 200, orders.get(Number(id))) : problem(response, 404, 'No such order');
    }
    if (at === 'GET /orders') {
      // 25 made-up orders, ten on a page. The tests add none of their own to them.
      const page = Number(url.searchParams.get('page') ?? 1);
      const ids = Array.from({ length: 25 }, (_, place) => place + 1).slice((page - 1) * 10, page * 10);
      return json(response, 200, { orders: ids.map(number => ({ id: number })), nextPage: page < 3 ? page + 1 : null });
    }
    if (at === 'DELETE /orders') {
      return orders.delete(Number(id)) ? json(response, 204) : problem(response, 404, 'No such order');
    }
    if (at === 'POST /files') {
      const type = request.headers['content-type'];
      const text = body.toString('latin1');
      const [, name] = text.match(/filename="?([^";\r\n]+)/);
      const start = text.indexOf('\r\n\r\n', text.indexOf('filename=')) + 4;
      const number = next++;
      files.set(number, { name, bytes: body.subarray(start, text.indexOf(`\r\n--${type.match(/boundary="?([^";]+)/)[1]}`, start)) });
      return json(response, 201, { id: number, name });
    }
    if (at === 'GET /files') {
      const file = files.get(Number(id));
      response.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="${file.name}"` });
      return response.end(file.bytes);
    }
    if (at === 'GET /services') {
      // A service that is still starting: it breaks the connection once, then says 503 once, then it is ready.
      const asked = (starts.get(id) ?? 0) + 1;
      starts.set(id, asked);
      if (asked === 1) return request.socket.destroy();
      return asked === 2 ? problem(response, 503, 'Starting') : json(response, 200, { status: 'ready' });
    }
    if (at === 'GET /page') {
      // Two parts load one after the other, and then the order appears.
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return response.end(`<!doctype html><html lang="en"><title>Order 42</title><p class="spinner">Loading</p><p class="spinner">Loading</p>
<script>
const [first, second] = document.querySelectorAll('.spinner');
setTimeout(() => first.remove(), 200);
setTimeout(() => { second.remove(); document.body.insertAdjacentHTML('beforeend', '<h1 id="order">Order 42</h1>'); }, 500);
</script></html>`);
    }
    if (at === 'GET /slow') return setTimeout(() => json(response, 200, { status: 'late' }), 3000);
    return problem(response, 404, 'No such page');
  });

  await new Promise(done => server.listen(port, '127.0.0.1', done));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    stop: () => { server.closeAllConnections(); return new Promise(done => server.close(done)); },
  };
}
