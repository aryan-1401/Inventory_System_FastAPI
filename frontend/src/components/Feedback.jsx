import Alert from './Alert';

export default function Feedback({
  error,
  success,
  onClearError,
  onClearSuccess,
}) {
  return (
    <>
      <Alert type="error" message={error} onClose={onClearError} />
      <Alert type="success" message={success} onClose={onClearSuccess} />
    </>
  );
}
