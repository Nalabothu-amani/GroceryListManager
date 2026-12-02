/* Input validation helpers – return an error string, or '' when valid */
const Validation = {
  quantity(v) {
    if (v === '' || v === null) return 'Please enter a quantity.';
    const n = Number(v);
    if (!Number.isInteger(n)) return 'Quantity must be a whole number.';
    if (n < 1) return 'Quantity must be at least 1.';
    if (n > 999) return 'Quantity cannot exceed 999.';
    return '';
  },
  product(id) { return id === '' || id == null ? 'Please select a product.' : ''; },
  discount(v) { const n = Number(v); return (isNaN(n) || n < 0 || n > 100) ? 'Discount must be 0–100.' : ''; }
};
