import { Toaster } from 'sonner';
import { useTheme } from '../lib/theme';

// Notificaciones con el tema activo (claro / oscuro)
export default function ThemedToaster() {
  const { resolved } = useTheme();
  return <Toaster richColors position="top-right" theme={resolved} />;
}
