import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

const anime = (id, title) => ({
  id, title, rating: 'PG-13', genres: ['Action'], description: 'A story.',
  image: 'cover.jpg', score: 8, episodes: 12, url: 'https://example.com',
});

const reply = (body, ok = true) => Promise.resolve({ ok, json: async () => body });
const sentBody = (call) => JSON.parse(global.fetch.mock.calls[call][1].body);

beforeEach(() => {
  global.fetch = jest.fn();
});

test('Load more adds the next page using the filters that were searched', async () => {
  global.fetch
    .mockReturnValueOnce(reply({ anime: [anime(1, 'First')], total: 2, hasNextPage: true }))
    .mockReturnValueOnce(reply({ anime: [anime(1, 'First'), anime(2, 'Second')], total: 2, hasNextPage: false }));
  render(<App />);

  userEvent.click(screen.getByText('Get Anime Recommendations'));
  await screen.findByText('First');
  userEvent.selectOptions(screen.getByLabelText(/genre/i), 'Horror');
  userEvent.click(screen.getByText('Load more'));
  await screen.findByText('Second');

  expect(screen.getAllByText('First')).toHaveLength(1);
  expect(sentBody(1)).toEqual({ genre: 'Any', vibe: 'Any', ratings: [], page: 2 });
  expect(screen.queryByText('Load more')).not.toBeInTheDocument();
});

test('shows the error the backend sends', async () => {
  global.fetch.mockReturnValueOnce(reply({ error: 'The anime database is down.' }, false));
  render(<App />);
  userEvent.click(screen.getByText('Get Anime Recommendations'));
  expect(await screen.findByRole('alert')).toHaveTextContent('The anime database is down.');
});
