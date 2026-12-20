import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSnackbar } from 'notistack';

import NotistackProvider from './NotistackProvider';

const Trigger = () => {
  const { enqueueSnackbar } = useSnackbar();

  return <button onClick={() => enqueueSnackbar('Saved!')}>Save</button>;
};

describe('NotistackProvider', () => {
  it('should let its children show a snackbar', async () => {
    render(
      <NotistackProvider>
        <Trigger />
      </NotistackProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Saved!')).toBeInTheDocument();
  });
});
