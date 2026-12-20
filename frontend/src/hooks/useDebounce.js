import { useEffect, useState } from 'react';

// Devuelve el valor solo cuando deja de cambiar durante "delay" ms (búsquedas mientras se escribe)
export default function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
