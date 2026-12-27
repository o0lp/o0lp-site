// Fills in how a company buys a license. "licenseSales" and "licenseEmail" in a site's site.json switch each part on.
// Both stay null until the owner says that sales may start.
const escape = (text) => text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

export function licenseSale({ licenseSales: sales, licenseEmail: email }, repository) {
  if (email && !/^[^\s@<>"]+@o0lp\.com$/.test(email)) throw new Error('"licenseEmail" in site.json must be an address at o0lp.com, or null.');
  if (sales && !(sales.price && /^https:\/\//.test(sales.checkout ?? '') && email)) throw new Error('"licenseSales" in site.json needs a "price" and an https "checkout" address, and the site needs a "licenseEmail".');
  const contact = email && `<a href="mailto:${escape(email)}" data-testid="license-email">${escape(email)}</a>`;
  if (sales) {
    return `<p data-testid="license-price">${escape(sales.price)}, for one company and every person in it.</p>
      <p><a class="button" href="${escape(sales.checkout)}" data-testid="license-buy">Buy a license</a></p>
      <p data-testid="how-to-buy">For an invoice or a question, write to ${contact}.</p>`;
  }
  if (email) return `<p data-testid="how-to-buy">Commercial licenses are not on sale yet. To hear when they are, write to ${contact}.</p>`;
  return `<p data-testid="how-to-buy">Commercial licenses are not on sale yet. To hear when they are, <a href="https://github.com/o0lp/${repository}/issues" data-testid="license-request">open an issue on GitHub</a>. Issues are public, so leave out your company’s details.</p>`;
}
