import { useContext } from 'react';
import { ConfirmContext } from '../context/confirmContext';

export default function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm debe usarse dentro de <ConfirmProvider>');
  return confirm;
}
