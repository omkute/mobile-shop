import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { sampleProductList } from '../../test/handlers';
import { renderApp } from '../../test/render-app';
import { server } from '../../test/server';

describe('catalog behavior', () => {
  it('navigates from a product card to full detail and back', async () => {
    const user = userEvent.setup();
    renderApp();

    const link = await screen.findByRole('link', { name: /iPhone 15/i });
    await user.click(link);

    expect(await screen.findByRole('heading', { name: 'iPhone 15', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('A test iPhone.')).toBeInTheDocument();
    expect(screen.getByText('₹79,900')).toBeInTheDocument();
    expect(screen.getByText('128 GB')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to catalog/i }));
    expect(await screen.findByRole('heading', { name: 'iPhone 15', level: 3 })).toBeInTheDocument();
  });

  it('shows a not-found state for an unknown product', async () => {
    renderApp(['/products/does-not-exist']);
    expect(await screen.findByText('Phone not found')).toBeInTheDocument();
  });

  it('retries a failed detail load', async () => {
    let attempts = 0;
    server.use(
      http.get('*/api/products/iphone-15', () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json(
              { error: { code: 'INTERNAL_ERROR', message: 'boom' } },
              { status: 500 },
            )
          : HttpResponse.json(sampleProductList.items[0]);
      }),
    );

    const user = userEvent.setup();
    renderApp(['/products/iphone-15']);

    expect(await screen.findByText('We couldn’t load this phone')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'iPhone 15', level: 1 })).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it('builds the request and URL state from applied filters', async () => {
    let lastUrl = '';
    server.use(
      http.get('*/api/products', ({ request }) => {
        lastUrl = request.url;
        return HttpResponse.json(sampleProductList);
      }),
    );

    const user = userEvent.setup();
    renderApp();

    await user.type(screen.getByLabelText(/search phones/i), 'pixel');
    await user.type(screen.getByLabelText(/filter by brand/i), 'Google');
    await user.type(screen.getByLabelText(/minimum price in rupees/i), '50');
    await user.type(screen.getByLabelText(/maximum price in rupees/i), '100');
    await user.selectOptions(screen.getByLabelText(/sort phones/i), 'price_asc');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await screen.findByRole('heading', { name: 'iPhone 15', level: 3 });
    expect(lastUrl).toContain('q=pixel');
    expect(lastUrl).toContain('brand=Google');
    expect(lastUrl).toContain('minPrice=50');
    expect(lastUrl).toContain('maxPrice=100');
    expect(lastUrl).toContain('sort=price_asc');
  });

  it('resets to page 1 when filters change', async () => {
    let lastUrl = '';
    server.use(
      http.get('*/api/products', ({ request }) => {
        lastUrl = request.url;
        return HttpResponse.json({ ...sampleProductList, totalPages: 2, page: 1 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/?page=2']);

    await user.type(screen.getByLabelText(/search phones/i), 'pixel');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await screen.findByRole('heading', { name: 'iPhone 15', level: 3 });
    expect(lastUrl).toContain('page=1');
  });

  it('preserves filters when paginating', async () => {
    let lastUrl = '';
    server.use(
      http.get('*/api/products', ({ request }) => {
        lastUrl = request.url;
        return HttpResponse.json({ ...sampleProductList, totalPages: 2, page: 1 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/?q=pixel']);

    const next = await screen.findByRole('link', { name: /next/i });
    await user.click(next);

    await screen.findByRole('heading', { name: 'iPhone 15', level: 3 });
    expect(lastUrl).toContain('q=pixel');
    expect(lastUrl).toContain('page=2');
  });

  it('shows an unfiltered empty state', async () => {
    server.use(
      http.get('*/api/products', () => {
        return HttpResponse.json({ items: [], page: 1, pageSize: 12, total: 0, totalPages: 0 });
      }),
    );

    renderApp();
    expect(await screen.findByText('Every phone is sold out')).toBeInTheDocument();
  });

  it('shows a filtered empty state with clear action', async () => {
    let lastUrl = '';
    server.use(
      http.get('*/api/products', ({ request }) => {
        lastUrl = request.url;
        return HttpResponse.json({ items: [], page: 1, pageSize: 12, total: 0, totalPages: 0 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/?q=zzz']);

    expect(await screen.findByText('No phones match these filters')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /clear filters/i })[0]!);
    await screen.findByText('Every phone is sold out');
    expect(lastUrl).not.toContain('q=');
  });

  it('disables the previous control on the first page and next on the last page', async () => {
    server.use(
      http.get('*/api/products', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page') ?? '1');
        return HttpResponse.json({ ...sampleProductList, totalPages: 2, page });
      }),
    );

    const user = userEvent.setup();
    renderApp();

    const previous = await screen.findByRole('button', { name: /previous/i });
    expect(previous).toBeDisabled();
    const next = await screen.findByRole('link', { name: /next/i });
    await user.click(next);

    expect(await screen.findByRole('button', { name: /next/i })).toBeDisabled();
    expect(screen.getByRole('link', { name: /previous/i })).toBeInTheDocument();
  });

  it('preserves filters through the previous page link', async () => {
    let lastUrl = '';
    server.use(
      http.get('*/api/products', ({ request }) => {
        lastUrl = request.url;
        return HttpResponse.json({ ...sampleProductList, totalPages: 2, page: 2 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/?q=pixel&page=2']);
    const previous = await screen.findByRole('link', { name: /previous/i });
    await user.click(previous);

    expect(lastUrl).toContain('q=pixel');
    expect(lastUrl).toContain('page=1');
  });

  it('sends direct detail entries to the catalog on back', async () => {
    // Simulate prior browser-tab history; MemoryRouter still supplies the
    // direct in-app entry for /products/:slug, so the old window.history.length
    // check would incorrectly navigate away instead of to '/'.
    window.history.pushState({}, '', '/');
    const user = userEvent.setup();
    renderApp(['/products/iphone-15']);

    const back = await screen.findByRole('button', { name: /back to catalog/i });
    await user.click(back);
    expect(
      await screen.findByRole('heading', { name: 'Phones worth your money', level: 2 }),
    ).toBeInTheDocument();
  });

  it('preserves catalog URL state across detail navigation', async () => {
    server.use(
      http.get('*/api/products', () => {
        return HttpResponse.json({ ...sampleProductList, totalPages: 2 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/?q=pixel&page=2']);

    expect(screen.getByLabelText(/search phones/i)).toHaveValue('pixel');

    await user.click(await screen.findByRole('link', { name: /iPhone 15/i }));
    expect(await screen.findByRole('heading', { name: 'iPhone 15', level: 1 })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to catalog/i }));
    expect(await screen.findByRole('heading', { name: 'iPhone 15', level: 3 })).toBeInTheDocument();
    expect(screen.getByLabelText(/search phones/i)).toHaveValue('pixel');
  });
});
