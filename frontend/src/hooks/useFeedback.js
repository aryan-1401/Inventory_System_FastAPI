import { useCallback, useEffect, useState } from 'react';

export function useFeedback(autoDismissMs = 5000) {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!success || !autoDismissMs) return undefined;
    const timer = setTimeout(() => setSuccess(''), autoDismissMs);
    return () => clearTimeout(timer);
  }, [success, autoDismissMs]);

  const clearError = useCallback(() => setError(''), []);
  const clearSuccess = useCallback(() => setSuccess(''), []);

  const showError = useCallback((message) => {
    setSuccess('');
    setError(message);
  }, []);

  const showSuccess = useCallback((message) => {
    setError('');
    setSuccess(message);
  }, []);

  const clearAll = useCallback(() => {
    setError('');
    setSuccess('');
  }, []);

  return {
    error,
    success,
    showError,
    showSuccess,
    clearError,
    clearSuccess,
    clearAll,
  };
}
