import { AxiosError } from 'axios';

export interface NetworkStatusSnapshot {
  visible: boolean
  message: string
  failedAt: number | null
}

type Listener = (snapshot: NetworkStatusSnapshot) => void;

const DEFAULT_MESSAGE = 'No connection to the server. Please check your connection.';

let currentSnapshot: NetworkStatusSnapshot = {
  visible: false,
  message: DEFAULT_MESSAGE,
  failedAt: null,
};

const listeners = new Set<Listener>();

const emit = () => {
  listeners.forEach((listener) => listener(currentSnapshot));
};

export const getNetworkStatus = (): NetworkStatusSnapshot => currentSnapshot;

export const subscribeNetworkStatus = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const isNetworkOrGatewayError = (error: AxiosError): boolean => {
  if (error.code === 'ERR_CANCELED') {
    return false;
  }
  if (!error.response) {
    return true;
  }
  return error.response.status >= 502 && error.response.status <= 504;
};

export const reportNetworkError = (customMessage?: string): void => {
  const nextMessage = customMessage || DEFAULT_MESSAGE;
  if (currentSnapshot.visible && currentSnapshot.message === nextMessage) {
    return;
  }
  currentSnapshot = {
    visible: true,
    message: nextMessage,
    failedAt: Date.now(),
  };
  emit();
};

export const reportNetworkRecovery = (): void => {
  if (!currentSnapshot.visible && currentSnapshot.failedAt === null) {
    return;
  }
  currentSnapshot = {
    visible: false,
    message: DEFAULT_MESSAGE,
    failedAt: null,
  };
  emit();
};

export const dismissNetworkError = (): void => {
  if (!currentSnapshot.visible) {
    return;
  }
  currentSnapshot = {
    ...currentSnapshot,
    visible: false,
  };
  emit();
};
