/**
 * Evita inflar contadores de visitas: un mismo usuario solo suma una visita
 * por elemento dentro de la ventana indicada (en memoria, por proceso).
 * El frontend recarga el hilo tras cada respuesta/edición; sin esto, cada
 * recarga contaría como una visita nueva.
 */
const createViewTracker = ({ windowMs = 30 * 60 * 1000, maxEntries = 10000 } = {}) => {
  const seen = new Map(); // clave -> timestamp de la última visita contada

  return {
    // Devuelve true si la visita debe contarse (y la registra)
    shouldCount(key, now = Date.now()) {
      const last = seen.get(key);
      if (last !== undefined && now - last < windowMs) return false;
      seen.delete(key); // reinsertar al final: el Map queda ordenado por antigüedad
      seen.set(key, now);
      if (seen.size > maxEntries) seen.delete(seen.keys().next().value);
      return true;
    },
  };
};

module.exports = { createViewTracker };
