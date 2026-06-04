import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ordersApi } from '../api/orders';
import { productsApi } from '../api/products';
import { customersApi } from '../api/customers';
import { useAsync } from '../hooks/useAsync';
import { useFeedback } from '../hooks/useFeedback';
import { ORDER_STATUSES } from '../constants';
import PageHeader from '../components/PageHeader';
import Feedback from '../components/Feedback';
import FormField from '../components/FormField';
import {
  hasErrors,
  inputClass,
  validateOrderForm,
  validateOrderStatus,
} from '../utils/validation';

const emptyLine = { product_id: '', quantity: '1' };

export default function OrdersPage() {
  const {
    data: orders = [],
    loading,
    error: loadError,
    setError: setLoadError,
    reload,
  } = useAsync(() => ordersApi.list(), []);
  const {
    error,
    success,
    showError,
    showSuccess,
    clearError,
    clearSuccess,
    clearAll,
  } = useFeedback();

  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [lines, setLines] = useState([{ ...emptyLine }]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusEdit, setStatusEdit] = useState({});
  const [statusErrors, setStatusErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([productsApi.list(), customersApi.list()])
      .then(([p, c]) => {
        setProducts(p);
        setCustomers(c);
        if (c.length && !customerId) setCustomerId(String(c[0].id));
      })
      .catch((err) => showError(err.message));
  }, []);

  function updateLine(index, field, value) {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, [field]: value } : line))
    );
    setFieldErrors((prev) => {
      if (!prev.lines?.[index]) return prev;
      const nextLines = [...prev.lines];
      nextLines[index] = { ...nextLines[index] };
      delete nextLines[index][field === 'product_id' ? 'product' : field];
      return { ...prev, lines: nextLines };
    });
    clearError();
  }

  function addLine() {
    setLines((prev) => [...prev, { ...emptyLine }]);
  }

  function removeLine(index) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleCreate(e) {
    e.preventDefault();
    const errors = validateOrderForm(customerId, lines, products);
    setFieldErrors(errors);
    if (hasErrors(errors)) {
      showError(errors.general || 'Please fix the highlighted fields.');
      return;
    }

    setBusy(true);
    clearAll();
    try {
      const created = await ordersApi.create({
        customer_id: Number(customerId),
        items: lines.map((l) => ({
          product_id: Number(l.product_id),
          quantity: Number(l.quantity),
        })),
      });
      setLines([{ ...emptyLine }]);
      showSuccess(`Order #${created.id} created successfully.`);
      const updatedProducts = await productsApi.list();
      setProducts(updatedProducts);
      await reload();
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusUpdate(orderId) {
    const status = statusEdit[orderId] ?? '';
    const statusError = validateOrderStatus(status);
    setStatusErrors((s) => ({ ...s, [orderId]: statusError }));
    if (statusError) {
      showError(statusError);
      return;
    }

    clearAll();
    try {
      await ordersApi.update(orderId, { status: status.trim() });
      setStatusEdit((s) => {
        const next = { ...s };
        delete next[orderId];
        return next;
      });
      setStatusErrors((s) => {
        const next = { ...s };
        delete next[orderId];
        return next;
      });
      showSuccess(`Order #${orderId} status updated.`);
      await reload();
    } catch (err) {
      showError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this order? Stock will be restored.')) return;
    clearAll();
    try {
      await ordersApi.remove(id);
      showSuccess(`Order #${id} deleted. Stock restored.`);
      const updatedProducts = await productsApi.list();
      setProducts(updatedProducts);
      await reload();
    } catch (err) {
      showError(err.message);
    }
  }

  return (
    <>
      <PageHeader title="Orders" subtitle="Create and manage customer orders" />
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
          <h2>Place order</h2>
          <form className="form" onSubmit={handleCreate} noValidate>
            <FormField label="Customer" error={fieldErrors.customer}>
              <select
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setFieldErrors((prev) => {
                    const next = { ...prev };
                    delete next.customer;
                    return next;
                  });
                  clearError();
                }}
                className={inputClass(fieldErrors.customer)}
              >
                <option value="">Select customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} — {c.name}
                  </option>
                ))}
              </select>
            </FormField>

            <fieldset className="line-items">
              <legend>Line items</legend>
              {fieldErrors.general && (
                <p className="form-error-banner">{fieldErrors.general}</p>
              )}
              {lines.map((line, index) => (
                <div key={index} className="line-row-block">
                  <div className="line-row-inner">
                    <div style={{ flex: 1, minWidth: 180 }}>
                      <select
                        value={line.product_id}
                        onChange={(e) =>
                          updateLine(index, 'product_id', e.target.value)
                        }
                        className={inputClass(fieldErrors.lines?.[index]?.product)}
                      >
                        <option value="">Product</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            #{p.id} {p.name} (stock: {p.quantity_in_stock})
                          </option>
                        ))}
                      </select>
                      {fieldErrors.lines?.[index]?.product && (
                        <span className="field-error">
                          {fieldErrors.lines[index].product}
                        </span>
                      )}
                    </div>
                    <div>
                      <input
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={(e) =>
                          updateLine(index, 'quantity', e.target.value)
                        }
                        className={inputClass(fieldErrors.lines?.[index]?.quantity)}
                      />
                      {fieldErrors.lines?.[index]?.quantity && (
                        <span className="field-error">
                          {fieldErrors.lines[index].quantity}
                        </span>
                      )}
                    </div>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-small btn-ghost"
                        onClick={() => removeLine(index)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button type="button" className="btn btn-small" onClick={addLine}>
                + Add line
              </button>
            </fieldset>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              Create order
            </button>
          </form>
        </section>

        <section className="card table-card">
          <h2>All orders</h2>
          {loading ? (
            <p className="muted">Loading…</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th>Items</th>
                    <th>Created</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="muted">
                        No orders yet
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o.id}>
                        <td>{o.id}</td>
                        <td>#{o.customer_id}</td>
                        <td>
                          <div className="status-cell">
                            <select
                              value={statusEdit[o.id] ?? ''}
                              onChange={(e) =>
                                setStatusEdit((s) => ({
                                  ...s,
                                  [o.id]: e.target.value,
                                }))
                              }
                              className={inputClass(statusErrors[o.id])}
                            >
                              <option value="">Change status…</option>
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="btn btn-small"
                              onClick={() => handleStatusUpdate(o.id)}
                            >
                              Save
                            </button>
                          </div>
                          {statusErrors[o.id] && (
                            <span className="field-error">{statusErrors[o.id]}</span>
                          )}
                          <span className="muted small">Current: {o.status}</span>
                        </td>
                        <td>${o.total_amount}</td>
                        <td>
                          <ul className="item-list">
                            {o.items?.map((item) => (
                              <li key={item.id}>
                                P#{item.product_id} × {item.quantity} @ $
                                {item.unit_price}
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="muted small">
                          {new Date(o.created_at).toLocaleString()}
                        </td>
                        <td className="row-actions">
                          <Link to={`/orders/${o.id}`} className="btn btn-small">
                            View
                          </Link>
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => handleDelete(o.id)}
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
