import { ORDER_STATUSES } from '../constants';

export function validateProductForm(form) {
  const errors = {};
  if (!form.name?.trim()) errors.name = 'Name is required.';
  if (!form.sku?.trim()) errors.sku = 'SKU is required.';
  const stock = Number(form.quantity_in_stock);
  if (form.quantity_in_stock === '' || Number.isNaN(stock) || stock < 0) {
    errors.quantity_in_stock = 'Stock must be 0 or greater.';
  }
  const price = Number(form.unit_price);
  if (form.unit_price === '' || Number.isNaN(price) || price < 0) {
    errors.unit_price = 'Price must be 0 or greater.';
  }
  return errors;
}

export function validateCustomerForm(form) {
  const errors = {};
  if (!form.name?.trim()) errors.name = 'Name is required.';
  if (!form.email?.trim()) {
    errors.email = 'Email is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

export function validateOrderForm(customerId, lines, products) {
  const errors = {};
  if (!customerId) errors.customer = 'Select a customer.';

  const productMap = Object.fromEntries(products.map((p) => [String(p.id), p]));
  const lineErrors = [];
  const productIds = [];

  lines.forEach((line, index) => {
    const lineErr = {};
    if (!line.product_id) {
      lineErr.product = 'Select a product.';
    } else {
      productIds.push(line.product_id);
      const qty = Number(line.quantity);
      if (!line.quantity || Number.isNaN(qty) || qty < 1) {
        lineErr.quantity = 'Quantity must be at least 1.';
      } else {
        const product = productMap[line.product_id];
        if (product && qty > product.quantity_in_stock) {
          lineErr.quantity = `Only ${product.quantity_in_stock} in stock for ${product.name}.`;
        }
      }
    }
    lineErrors[index] = lineErr;
  });

  if (lineErrors.some((e) => e && Object.keys(e).length > 0)) {
    errors.lines = lineErrors;
  }

  if (productIds.length && new Set(productIds).size !== productIds.length) {
    errors.general = 'Each product can only appear once per order.';
  }

  return errors;
}

export function validateOrderStatus(status) {
  if (!status?.trim()) return 'Enter a status.';
  if (!ORDER_STATUSES.includes(status.trim())) {
    return `Status must be one of: ${ORDER_STATUSES.join(', ')}.`;
  }
  return '';
}

export function hasErrors(errors) {
  if (!errors || Object.keys(errors).length === 0) return false;
  if (errors.general) return true;
  if (errors.lines) {
    return errors.lines.some((line) => line && Object.keys(line).length > 0);
  }
  return Object.keys(errors).length > 0;
}

export function inputClass(error) {
  return error ? 'input-invalid' : '';
}
