import { useState } from 'react';
import { productsApi } from '../api/products';
import { useAsync } from '../hooks/useAsync';
import { useFeedback } from '../hooks/useFeedback';
import PageHeader from '../components/PageHeader';
import Feedback from '../components/Feedback';
import FormField from '../components/FormField';
import {
  hasErrors,
  inputClass,
  validateProductForm,
} from '../utils/validation';

const emptyForm = {
  name: '',
  sku: '',
  description: '',
  quantity_in_stock: '0',
  unit_price: '',
};

export default function ProductsPage() {
  const {
    data: products = [],
    loading,
    error: loadError,
    setError: setLoadError,
    reload,
  } = useAsync(() => productsApi.list(), []);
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
  const [editId, setEditId] = useState(null);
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

  function startEdit(product) {
    clearAll();
    setFieldErrors({});
    setEditId(product.id);
    setForm({
      name: product.name,
      sku: product.sku,
      description: product.description ?? '',
      quantity_in_stock: String(product.quantity_in_stock),
      unit_price: String(product.unit_price),
    });
  }

  function cancelEdit() {
    setEditId(null);
    setForm(emptyForm);
    setFieldErrors({});
    clearAll();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errors = validateProductForm(form);
    setFieldErrors(errors);
    if (hasErrors(errors)) {
      showError('Please fix the highlighted fields.');
      return;
    }

    setBusy(true);
    clearAll();
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        description: form.description.trim() || null,
        quantity_in_stock: Number(form.quantity_in_stock),
        unit_price: form.unit_price,
      };
      if (editId) {
        await productsApi.update(editId, {
          name: payload.name,
          description: payload.description,
          quantity_in_stock: payload.quantity_in_stock,
          unit_price: payload.unit_price,
        });
        showSuccess(`Product #${editId} updated successfully.`);
        cancelEdit();
      } else {
        await productsApi.create(payload);
        setForm(emptyForm);
        showSuccess('Product created successfully.');
      }
      await reload();
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this product?')) return;
    clearAll();
    try {
      await productsApi.remove(id);
      if (editId === id) cancelEdit();
      showSuccess(`Product #${id} deleted.`);
      await reload();
    } catch (err) {
      showError(err.message);
    }
  }

  return (
    <>
      <PageHeader title="Products" subtitle="Manage inventory items and stock levels" />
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
          <h2>{editId ? `Edit product #${editId}` : 'Create product'}</h2>
          <form className="form" onSubmit={handleSubmit} noValidate>
            <FormField label="Name" error={fieldErrors.name}>
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                className={inputClass(fieldErrors.name)}
              />
            </FormField>
            <FormField label="SKU" error={fieldErrors.sku}>
              <input
                name="sku"
                value={form.sku}
                onChange={updateField}
                disabled={!!editId}
                className={inputClass(fieldErrors.sku)}
              />
            </FormField>
            <FormField label="Description" error={fieldErrors.description}>
              <input
                name="description"
                value={form.description}
                onChange={updateField}
                className={inputClass(fieldErrors.description)}
              />
            </FormField>
            <FormField label="Stock" error={fieldErrors.quantity_in_stock}>
              <input
                name="quantity_in_stock"
                type="number"
                min="0"
                value={form.quantity_in_stock}
                onChange={updateField}
                className={inputClass(fieldErrors.quantity_in_stock)}
              />
            </FormField>
            <FormField label="Unit price" error={fieldErrors.unit_price}>
              <input
                name="unit_price"
                type="number"
                step="0.01"
                min="0"
                value={form.unit_price}
                onChange={updateField}
                className={inputClass(fieldErrors.unit_price)}
              />
            </FormField>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {editId ? 'Update' : 'Create'}
              </button>
              {editId && (
                <button type="button" className="btn btn-ghost" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card table-card">
          <h2>All products</h2>
          {loading ? (
            <p className="muted">Loading…</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>SKU</th>
                    <th>Stock</th>
                    <th>Price</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="muted">
                        No products yet
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => (
                      <tr key={p.id}>
                        <td>{p.id}</td>
                        <td>{p.name}</td>
                        <td>
                          <code>{p.sku}</code>
                        </td>
                        <td>{p.quantity_in_stock}</td>
                        <td>${p.unit_price}</td>
                        <td className="row-actions">
                          <button
                            type="button"
                            className="btn btn-small"
                            onClick={() => startEdit(p)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => handleDelete(p.id)}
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
