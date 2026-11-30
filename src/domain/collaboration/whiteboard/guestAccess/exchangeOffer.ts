/**
 * WP-OFF1's offer exchange (server internal/adapter/http/public_alias.go): the bare whiteboard alias or an issued offer
 * token answers the offered target; the server sets the session cookie only when it starts a guest session, so a
 * signed-in visitor keeps their own session. A refusal carries the server's public reason as `error`.
 */
export const OFFER_EXCHANGE_PATH = '/api/auth/offers/exchange';

export type OfferExchange = { targetId: string } | { error: string };

export const exchangeOffer = async (offer: { whiteboard: string } | { token: string }): Promise<OfferExchange> => {
  const response = await fetch(OFFER_EXCHANGE_PATH, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(offer),
  });
  const body: { targetId?: string; error?: string } = await response.json();
  return response.ok && body.targetId ? { targetId: body.targetId } : { error: body.error ?? 'exchange_unavailable' };
};
