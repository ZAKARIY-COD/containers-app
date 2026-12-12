import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function Reports({ containers }) {
  const [invoices, setInvoices] = useState([])
  const [invoiceLines, setInvoiceLines] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const { data: invData } = await supabase.from('invoices').select('*')
    const { data: lineData } = await supabase.from('invoice_lines').select('*')
    setInvoices(invData || [])
    setInvoiceLines(lineData || [])
    setLoading(false)
  }

  if (loading) return <div className="card">جاري تحميل التقارير...</div>

  // حساب الإجماليات العامة
  const totalSales = invoiceLines.reduce((sum, line) => sum + Number(line.total), 0)
  const totalCost = invoiceLines.reduce((sum, line) => sum + (Number(line.cost_price) * Number(line.quantity)), 0)
  const totalProfit = totalSales - totalCost

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <div className="card" style={{ borderTop: '4px solid var(--primary)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>إجمالي المبيعات</h3>
          <p style={{ fontSize: '24px', fontWeight: '800' }}>{totalSales.toLocaleString('ar-LY')} د.ل</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid var(--danger)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>إجمالي التكلفة</h3>
          <p style={{ fontSize: '24px', fontWeight: '800' }}>{totalCost.toLocaleString('ar-LY')} د.ل</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid var(--success)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>صافي الربح</h3>
          <p style={{ fontSize: '24px', fontWeight: '800', color: 'var(--success)' }}>{totalProfit.toLocaleString('ar-LY')} د.ل</p>
        </div>
      </div>

      <h2 style={{ marginBottom: '20px' }}>تفاصيل الأصناف المباعة</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>اسم الصنف</th>
              <th>الكمية المباعة</th>
              <th>سعر البيع</th>
              <th>التكلفة (FOB)</th>
              <th>الربح</th>
            </tr>
          </thead>
          <tbody>
            {invoiceLines.map(line => {
              const lineProfit = (Number(line.unit_price) - Number(line.cost_price)) * Number(line.quantity)
              return (
                <tr key={line.id}>
                  <td><strong>{line.item_name}</strong></td>
                  <td>{line.quantity}</td>
                  <td>{line.unit_price} د.ل</td>
                  <td>{line.cost_price} د.ل</td>
                  <td style={{ color: lineProfit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 'bold' }}>
                    {lineProfit.toLocaleString('ar-LY')} د.ل
                  </td>
                </tr>
              )
            })}
            {invoiceLines.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>لا توجد مبيعات مسجلة بعد</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
