import { env } from '@/main/env';

type CallConfig = {
  /** Base URL of the call-token service the call UI asks for media credentials. Empty when calls are off. */
  livekitServiceUrl: string;
};

const getCallConfig = (): CallConfig => ({
  livekitServiceUrl: env?.VITE_APP_LIVEKIT_SERVICE_URL?.trim() ?? '',
});

/** Calls exist only where the environment names a call-token service; an empty value switches every call surface off. */
const isCallsConfigured = (): boolean => getCallConfig().livekitServiceUrl !== '';

/**
 * Whether this browser can carry a call. Without WebRTC (switched off by a privacy setting or an
 * extension, or not implemented) the browser has no peer connections, and the call UI fails with an
 * error that names no cause.
 */
const isWebRtcAvailable = (): boolean => typeof globalThis.RTCPeerConnection === 'function';

export type { CallConfig };
export { getCallConfig, isCallsConfigured, isWebRtcAvailable };
