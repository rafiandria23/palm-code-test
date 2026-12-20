import { act, renderHook } from '@testing-library/react';

import ReduxProvider from '../components/providers/ReduxProvider';
import bookingSlice from '../stores/booking';
import { useAppDispatch, useAppSelector } from './store';

describe('store hooks', () => {
  it('should read from and write to the app store', () => {
    const { result } = renderHook(
      () => ({
        dispatch: useAppDispatch(),
        loading: useAppSelector((state) => state.booking.loading),
      }),
      { wrapper: ReduxProvider },
    );

    expect(result.current.loading).toBe(false);

    act(() => {
      result.current.dispatch(bookingSlice.actions.setLoading(true));
    });

    expect(result.current.loading).toBe(true);
  });
});
