import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { sampleProductList } from './test/handlers';
import { renderApp } from './test/render-app';
import { server } from './test/server';

describe('catalog page', () => {
  it('shows products, prices, and stock states from the API', async () => {
    renderApp();

    expect(screen.getByRole('status')).toHaveTextContent('Loading phones…');

    expect(await screen.findByRole('heading', { name: 'iPhone 15', level: 3 })).toBeInTheDocument();

    const catalog = screen.getByRole('list', { name: 'Smartphones' });
    expect(within(catalog).getByText('₹79,900')).toBeInTheDocument();
    expect(within(catalog).getByText('Only 2 left')).toBeInTheDocument();
    expect(within(catalog).getByText('Sold out')).toBeInTheDocument();
    expect(screen.getByText('2 phones, each one tested by us')).toBeInTheDocument();
  });

  it('shows an error and recovers when the shopper retries', async () => {
    let attempts = 0;
    server.use(
      http.get('*/api/products', () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json(
              { error: { code: 'INTERNAL_ERROR', message: 'Catalog exploded' } },
              { status: 500 },
            )
          : HttpResponse.json(sampleProductList);
      }),
    );

    const user = userEvent.setup();
    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t load the catalog');

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'iPhone 15', level: 3 })).toBeInTheDocument();
    expect(attempts).toBe(2);
  });
});
