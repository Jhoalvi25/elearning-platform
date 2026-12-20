import Alert from './Alert';
import Button from './Button';

// Muestra el error de una consulta de TanStack Query con botón de reintentar
export default function QueryError({ error, onRetry }) {
  return (
    <Alert
      type="error"
      action={
        onRetry && (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Reintentar
          </Button>
        )
      }
    >
      {error?.message || 'No se pudieron cargar los datos'}
    </Alert>
  );
}
