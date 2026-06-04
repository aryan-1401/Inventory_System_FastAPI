import { useState } from 'react';
import { customersApi } from '../api/customers';
import { useAsync } from '../hooks/useAsync';
import { useFeedback } from '../hooks/useFeedback';
import PageHeader from '../components/PageHeader';
import Feedback from '../components/Feedback';
import FormField from '../components/FormField';
import {
  hasErrors,
  inputClass,
  validateCustomerForm,
} from '../utils/validation';

const emptyForm = { name: '', email: '', phone: '' };

export default function CustomersPage() {
  const {
    data: customers = [],
    loading,
    error: loadError,
    setError: setLoadError,
    reload,
  } = useAsync(() => customersApi.list(), []);
  const {
    error,
    success,
    showError,
    showSuccess,
    clearError,
    clearSuccess,
    clearAll,
  } = useFeedback();

  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  function updateField(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
    clearError();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errors = validateCustomerForm(form);
    setFieldErrors(errors);
    if (hasErrors(errors)) {
      showError('Please fix the highlighted fields.');
      return;
    }

    setBusy(true);
    clearAll();
    try {
      await customersApi.create({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
      });
      setForm(emptyForm);
      showSuccess('Customer created successfully.');
      await reload();
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this customer?')) return;
    clearAll();
    try {
      await customersApi.remove(id);
      showSuccess(`Customer #${id} deleted.`);
      await reload();
    } catch (err) {
      showError(err.message);
    }
  }

  return (
    <>
      <PageHeader title="Customers" subtitle="Add and manage customer records" />
      <Feedback
        error={loadError || error}
        success={success}
        onClearError={() => {
          setLoadError('');
          clearError();
        }}
        onClearSuccess={clearSuccess}
      />

      <div className="page-grid">
        <section className="card">
          <h2>Create customer</h2>
          <form className="form" onSubmit={handleSubmit} noValidate>
            <FormField label="Name" error={fieldErrors.name}>
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                className={inputClass(fieldErrors.name)}
              />
            </FormField>
            <FormField label="Email" error={fieldErrors.email}>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                className={inputClass(fieldErrors.email)}
              />
            </FormField>
            <FormField label="Phone" error={fieldErrors.phone}>
              <input
                name="phone"
                value={form.phone}
                onChange={updateField}
                className={inputClass(fieldErrors.phone)}
              />
            </FormField>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Create
              </button>
            </div>
          </form>
        </section>

        <section className="card table-card">
          <h2>All customers</h2>
          {loading ? (
            <p className="muted">Loading…</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="muted">
                        No customers yet
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => (
                      <tr key={c.id}>
                        <td>{c.id}</td>
                        <td>{c.name}</td>
                        <td>{c.email}</td>
                        <td>{c.phone || '—'}</td>
                        <td className="row-actions">
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => handleDelete(c.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
