export default function Dashboard({ containers, invoices, customers }) {
  const totalSales = invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
      <div className="card" style={{ borderTop: '4px solid var(--primary)' }}>
        <h3 style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '10px' }}>إجمالي الحاويات</h3>
        <p style={{ fontSize: '28px', fontWeight: '800' }}>{containers.length}</p>
      </div>
      <div className="card" style={{ borderTop: '4px solid var(--success)' }}>
        <h3 style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '10px' }}>إجمالي الفواتير</h3>
        <p style={{ fontSize: '28px', fontWeight: '800' }}>{invoices.length}</p>
      </div>
      <div className="card" style={{ borderTop: '4px solid #f59e0b' }}>
        <h3 style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '10px' }}>إجمالي المبيعات</h3>
        <p style={{ fontSize: '28px', fontWeight: '800' }}>{totalSales.toLocaleString('ar-LY')} <span style={{fontSize:'14px'}}>د.ل</span></p>
      </div>
      <div className="card" style={{ borderTop: '4px solid var(--danger)' }}>
        <h3 style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '10px' }}>إجمالي الزبائن</h3>
        <p style={{ fontSize: '28px', fontWeight: '800' }}>{customers.length}</p>
      </div>
    </div>
  )
}
