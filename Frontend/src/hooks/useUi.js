import { useContext } from 'react';
import { UiContext } from '../context/UiContext';

export default function useUi() {
  const context = useContext(UiContext);
  if (!context) throw new Error('useUi must be used inside <UiProvider>');
  return context;
}
