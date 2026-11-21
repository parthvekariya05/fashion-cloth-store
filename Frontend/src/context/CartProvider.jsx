import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import * as cartApi from '../api/cartApi';
import { getErrorMessage } from '../api/client';
import useAuth from '../hooks/useAuth';
import { CartContext } from './CartContext';

const EMPTY = { items: [], savedForLater: [], itemCount: 0, summary: null, canCheckout: false };

export default function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const owner = user?.id ?? 'guest';

  const { data, isLoading } = useQuery({
    queryKey: ['cart', owner],
    queryFn: cartApi.getCart,
    enabled: !authLoading,
    staleTime: 30_000,
  });

  // runs a cart action; the server answers with the new cart, which replaces the old one
  const run = useCallback(
    async (action) => {
      setBusy(true);
      try {
        const next = await action();
        queryClient.setQueryData(['cart', owner], next);
        return next;
      } catch (error) {
        toast.error(getErrorMessage(error));
        return null; // null means "it did not work"
      } finally {
        setBusy(false);
      }
    },
    [queryClient, owner]
  );

  const refresh = useCallback(() => queryClient.invalidateQueries({ queryKey: ['cart'] }), [queryClient]);

  const value = useMemo(() => {
    const cart = data ?? EMPTY;
    return {
      items: cart.items,
      savedForLater: cart.savedForLater,
      summary: cart.summary,
      itemCount: cart.itemCount,
      canCheckout: cart.canCheckout,
      loading: authLoading || isLoading,
      busy,
      refresh,
      addItem: (variantId, quantity = 1) => run(() => cartApi.addItem(variantId, quantity)),
      setQuantity: (variantId, quantity) => run(() => cartApi.setQuantity(variantId, quantity)),
      removeItem: (variantId) => run(() => cartApi.removeItem(variantId)),
      saveForLater: (variantId) => run(() => cartApi.saveForLater(variantId)),
      moveToCart: (variantId) => run(() => cartApi.moveToCart(variantId)),
      removeSaved: (variantId) => run(() => cartApi.removeSaved(variantId)),
    };
  }, [data, authLoading, isLoading, busy, refresh, run]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
