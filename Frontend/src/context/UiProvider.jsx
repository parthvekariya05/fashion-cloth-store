import { useMemo, useState } from 'react';
import { UiContext } from './UiContext';

// open/closed state of the cart drawer and the AI stylist, so any page can open them
export default function UiProvider({ children }) {
  const [cartOpen, setCartOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const value = useMemo(
    () => ({
      cartOpen,
      assistantOpen,
      openCart: () => setCartOpen(true),
      closeCart: () => setCartOpen(false),
      openAssistant: () => setAssistantOpen(true),
      closeAssistant: () => setAssistantOpen(false),
    }),
    [cartOpen, assistantOpen]
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}
