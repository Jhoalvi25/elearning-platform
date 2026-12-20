import { useState } from 'react';

/**
 * Estado mínimo de un formulario: valores, errores por campo y envío.
 * Los errores de validación del backend (ApiError.fieldErrors) se muestran
 * automáticamente bajo cada campo.
 */
export default function useForm(initialValues) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const field = (name) => ({
    name,
    value: values[name] ?? '',
    error: errors[name],
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      if (errors[name]) setErrors(({ [name]: _removed, ...rest }) => rest);
    },
  });

  const handleSubmit = (onSubmit, validate) => async (e) => {
    e.preventDefault();
    setFormError('');
    const clientErrors = validate?.(values) || {};
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValues, errors, formError, submitting, field, handleSubmit, reset: () => setValues(initialValues) };
}
