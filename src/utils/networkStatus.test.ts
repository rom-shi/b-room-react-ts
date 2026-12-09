import { AxiosError, AxiosHeaders } from 'axios';
import {
  dismissNetworkError,
  getNetworkStatus,
  isNetworkOrGatewayError,
  reportNetworkError,
  reportNetworkRecovery,
  subscribeNetworkStatus,
} from './networkStatus';

describe('networkStatus store', () => {
  beforeEach(() => {
    reportNetworkRecovery();
  });

  it('detects network errors without response and 502-504 gateway errors, ignoring 4xx and canceled requests', () => {
    const networkErr = new AxiosError('Network Error', 'ERR_NETWORK');
    expect(isNetworkOrGatewayError(networkErr)).toBe(true);

    const canceledErr = new AxiosError('Canceled', 'ERR_CANCELED');
    expect(isNetworkOrGatewayError(canceledErr)).toBe(false);

    const badRequestErr = new AxiosError(
      'Bad Request',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        data: { message: 'Invalid password' },
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: new AxiosHeaders() },
      },
    );
    expect(isNetworkOrGatewayError(badRequestErr)).toBe(false);

    const gatewayErr = new AxiosError(
      'Bad Gateway',
      'ERR_BAD_RESPONSE',
      undefined,
      undefined,
      {
        data: {},
        status: 503,
        statusText: 'Service Unavailable',
        headers: {},
        config: { headers: new AxiosHeaders() },
      },
    );
    expect(isNetworkOrGatewayError(gatewayErr)).toBe(true);
  });

  it('deduplicates repeated parallel network failures and auto-recovers on next successful response', () => {
    const events: boolean[] = [];
    const unsubscribe = subscribeNetworkStatus((snap) => {
      events.push(snap.visible);
    });

    reportNetworkError();
    reportNetworkError();
    reportNetworkError();

    expect(getNetworkStatus().visible).toBe(true);
    expect(events).toEqual([true]);

    dismissNetworkError();
    expect(getNetworkStatus().visible).toBe(false);

    reportNetworkError();
    expect(getNetworkStatus().visible).toBe(true);

    reportNetworkRecovery();
    expect(getNetworkStatus().visible).toBe(false);

    unsubscribe();
  });
});
