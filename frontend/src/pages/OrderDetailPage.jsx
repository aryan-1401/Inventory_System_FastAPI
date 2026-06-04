import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ordersApi } from '../api/orders';
import { useFeedback } from '../hooks/useFeedback';
import PageHeader from '../components/PageHeader';
import Feedback from '../components/Feedback';

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const { error, success, showError, clearError, clearSuccess } = useFeedback();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      clearError();
      try {
        const data = await ordersApi.get(orderId);
        if (!cancelled) setOrder(data);
      } catch (err) {
        if (!cancelled) showError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  return (
    <>
      <PageHeader
        title={`Order #${orderId}`}
        subtitle="Order details"
        action={
          <Link to="/orders" className="btn btn-secondary">
            Back to orders
          </Link>
        }
      />
      <Feedback
        error={error}
        success={success}
        onClearError={clearError}
        onClearSuccess={clearSuccess}
      />

      {loading ? (
        <p className="muted">Loading order…</p>
      ) : order ? (
        <div className="detail-grid">
          <section className="card">
            <h2>Summary</h2>
            <dl className="detail-list">
              <div>
                <dt>Order ID</dt>
                <dd>{order.id}</dd>
              </div>
              <div>
                <dt>Customer</dt>
                <dd>#{order.customer_id}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <span className="badge">{order.status}</span>
                </dd>
              </div>
              <div>
                <dt>Total amount</dt>
                <dd>${order.total_amount}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{new Date(order.created_at).toLocaleString()}</dd>
              </div>
            </dl>
          </section>

          <section className="card">
            <h2>Line items</h2>
            {order.items?.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Item ID</th>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Unit price</th>
                      <th>Line total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td>#{item.product_id}</td>
                        <td>{item.quantity}</td>
                        <td>${item.unit_price}</td>
                        <td>
                          ${(Number(item.unit_price) * item.quantity).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">No line items</p>
            )}
          </section>
        </div>
      ) : (
        !error && <p className="muted">Order not found.</p>
      )}
    </>
  );
}
