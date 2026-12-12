import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import CollectPayment from './CollectPayment'

export default function CustomerStatement({ customer, onClose, fetchCustomers }) {
  const [invoices, setInvoices] = useState([])
  const [payments, setPayments] = useState([])
  const [showPaymentModal, setShowPaymentModal] = useState(false)

  useEffect(() => {
    fetchData()
  }, [customer])

  const fetchData = async () => {
    // جلب فواتير الزبون
    const { data: invData } = await supabase
      .from('invoices')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: true })
    
    // جلب مدفوعات الزبون
    const { data: payData } = await supabase
      .from('payments')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: true })

    setInvoices(invData || [])
    setPayments(payData || [])
  }

  // حساب الإجماليات
  const totalInvoices = invoices.reduce((sum, inv) => sum + Number(inv.total), 0)
  const totalPayments = payments.reduce((sum, pay) => sum + Number(pay.amount), 0)
  const balance = totalInvoices - totalPayments

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2>كشف حساب: {customer.name}</h2>
          <p style={{ color: 'var(--text-muted)' }}>{customer.phone} • {customer.city}</p>
        </div>
        <button className="btn" style={{ background: 'var(--text-muted)' }} onClick={onClose}>عودة للزبائن</button>
      </div>

      {/* الإحصائيات */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '25px' }}>
        <div style={{ background: 'var(--bg-main)', padding: '15px', borderRadius: '10px' }}>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>إجمالي المشتريات</p>
          <p style={{ fontSize: '20px', fontWeight: 'bold' }}>{totalInvoices.toLocaleString('ar-LY')} د.ل</p>
        </div>
        <div style={{ background: 'var(--bg-main)', padding: '15px', borderRadius: '10px' }}>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>إجمالي المدفوعات</p>
          <p style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--success)' }}>{totalPayments.toLocaleString('ar-LY')} د.ل</p>
        </div>
        <div style={{ background: 'var(--bg-main)', padding: '15px', borderRadius: '10px' }}>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>المديونية المتبقية</p>
          <p style={{ fontSize: '20px', fontWeight: 'bold', color: balance > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {balance.toLocaleString('ar-LY')} د.ل
          </p>
        </div>
      </div>

      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-green" onClick={() => setShowPaymentModal(true)}>➕ تحصيل دفعة</button>
      </div>

      {/* جدول الحركات المالية */}
      <h3 style={{ marginBottom: '15px' }}>سجل الحركات</h3>
      <table>
        <thead><tr><th>التاريخ</th><th>البيان</th><th>مدين (فاتورة)</th><th>دائن (دفعة)</th></tr></thead>
        <tbody>
          {invoices.map(inv => (
            <tr key={inv.id}>
              <td>{new Date(inv.created_at).toLocaleDateString('ar-LY')}</td>
              <td>فاتورة رقم {inv.number}</td>
              <td style={{ color: 'var(--danger)' }}>{inv.total} د.ل</td>
              <td>—</td>
            </tr>
          ))}
          {payments.map(pay => (
            <tr key={pay.id}>
              <td>{new Date(pay.created_at).toLocaleDateString('ar-LY')}</td>
              <td>سند قبض</td>
              <td>—</td>
              <td style={{ color: 'var(--success)' }}>{pay.amount} د.ل</td>
            </tr>
          ))}
          {invoices.length === 0 && payments.length === 0 && (
            <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>لا توجد حركات مالية</td></tr>
          )}
        </tbody>
      </table>

      {/* نافذة تحصيل الدفعة */}
      {showPaymentModal && (
        <CollectPayment 
          customer={customer} 
          onClose={() => setShowPaymentModal(false)} 
          onSuccess={() => { setShowPaymentModal(false); fetchData(); fetchCustomers(); }}
        />
      )}
    </div>
  )
}
