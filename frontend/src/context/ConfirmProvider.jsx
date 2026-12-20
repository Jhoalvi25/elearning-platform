import { useCallback, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ConfirmContext } from './confirmContext';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';

/**
 * Diálogo de confirmación reutilizable:
 *   const confirm = useConfirm();
 *   if (await confirm({ title: '¿Eliminar?', danger: true })) { ... }
 */
export default function ConfirmProvider({ children }) {
  const [state, setState] = useState(null); // { options, resolve }

  const confirm = useCallback(
    (options) => new Promise((resolve) => setState({ options, resolve })),
    []
  );

  const close = (result) => {
    state?.resolve(result);
    setState(null);
  };

  const o = state?.options ?? {};
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(state)}
        onClose={() => close(false)}
        title={o.title}
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              Cancelar
            </Button>
            <Button variant={o.danger ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus>
              {o.confirmText ?? 'Confirmar'}
            </Button>
          </>
        }
      >
        <div className="flex gap-3">
          {o.danger && <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-500" />}
          <p className="text-sm text-slate-600">{o.description}</p>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}
