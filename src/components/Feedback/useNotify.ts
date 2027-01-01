import { useCallback } from 'react';
import { useAppDispatch } from '../../app/hooks';
import { noticeShown } from '../../features/ui/uiSlice';

/** Aviso breve para confirmar lo que se hizo. Los errores van junto a donde ocurrieron. */
export function useNotify() {
  const dispatch = useAppDispatch();
  return useCallback((message: string) => void dispatch(noticeShown(message)), [dispatch]);
}
