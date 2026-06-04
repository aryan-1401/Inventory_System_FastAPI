import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { healthApi } from '../api/client';
import { productsApi } from '../api/products';
import { customersApi } from '../api/customers';
import { ordersApi } from '../api/orders';
import { LOW_STOCK_THRESHOLD } from '../constants';
import { useFeedback } from '../hooks/useFeedback';
import PageHeader from '../components/PageHeader';
import Feedback from '../components/Feedback';

export default function DashboardPage() {
  const { error, success, showError, clearError, clearSuccess } = useFeedback();
  const [health, setHealth] = useState(null);
  const [counts, setCounts] = useState({ products: 0, customers: 0, orders: 0 });
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      clearError();
      try {
        const [h, products, customers, orders] = await Promise.all([
          healthApi.check(),
          productsApi.list(),
          customersApi.list(),
          ordersApi.list(),
        ]);
        setHealth(h);
        setCounts({
          products: products.length,
          customers: customers.length,
          orders: orders.length,
        });
        setLowStock(
          products.filter((p) => p.quantity_in_stock < LOW_STOCK_THRESHOLD)
        );
      } catch (err) {
        showError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your inventory and orders"
      />
      <Feedback
        error={error}
        success={success}
        onClearError={clearError}
        onClearSuccess={clearSuccess}
      />

      {loading ? (
        <p className="muted">Loading dashboard…</p>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-label">API status</span>
              <span className={`stat-value ${health ? 'ok' : ''}`}>
                {health ? health.status : 'offline'}
              </span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Products</span>
              <span className="stat-value">{counts.products}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Customers</span>
              <span className="stat-value">{counts.customers}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Orders</span>
              <span className="stat-value">{counts.orders}</span>
            </div>
            <div className="stat-card stat-card-warn">
              <span className="stat-label">Low stock</span>
              <span className="stat-value">{lowStock.length}</span>
              <span className="stat-hint">below {LOW_STOCK_THRESHOLD} units</span>
            </div>
          </div>

          <section className="card" style={{ marginBottom: '1.25rem' }}>
            <h2>Low stock products</h2>
            <p className="muted section-intro">
              Products with fewer than {LOW_STOCK_THRESHOLD} units in stock.
            </p>
            {lowStock.length === 0 ? (
              <p className="muted">All products are adequately stocked.</p>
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
                    </tr>
                  </thead>
                  <tbody>
                    {lowStock.map((p) => (
                      <tr key={p.id} className="row-low-stock">
                        <td>{p.id}</td>
                        <td>{p.name}</td>
                        <td>
                          <code>{p.sku}</code>
                        </td>
                        <td>
                          <span className="stock-warn">{p.quantity_in_stock}</span>
                        </td>
                        <td>${p.unit_price}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card quick-links">
            <h2>Quick actions</h2>
            <div className="link-row">
              <Link to="/products" className="btn btn-primary">
                Manage products
              </Link>
              <Link to="/customers" className="btn btn-secondary">
                Manage customers
              </Link>
              <Link to="/orders" className="btn btn-secondary">
                Manage orders
              </Link>
            </div>
          </section>
        </>
      )}
    </>
  );
}
