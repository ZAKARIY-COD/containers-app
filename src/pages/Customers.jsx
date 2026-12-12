import { useState } from 'react'
import { supabase } from '../supabaseClient'
import CustomerStatement from './CustomerStatement'

const DEFAULT_TENANT_ID = '00000000-0000-0000-0000-000000000001'

export default function Customers({ customers, fetchCustomers }) {
  const [showCustomerModal, setShowCustomerModal] = useState(false)
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', city: '', limit: 0 })
  const [loading, setLoading] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)

  const saveCustomer = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from('customers').insert([{
      tenant_id: DEFAULT_TENANT_ID,
      name: newCustomer.name,
      phone: newCustomer.phone,
      city: newCustomer.city,
      credit_limit: Number(newCustomer.limit)
    }])
    if (error) alert(error.message)
    else {
      setShowCustomerModal(false)
      setNewCustomer({ name: '', phone: '', city: '', limit: 0 })
      fetchCustomers()
    }
    setLoading(false)
  }

  if (selectedCustomer) {
    return <CustomerStatement customer={selectedCustomer} onClose={() => setSelectedCustomer(null)} fetchCustomers={fetchCustomers} />
  }

  return (
    <>
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn" onClick={() => setShowCustomerModal(true)}>➕ إضافة زبون</button>
      </div>
      <div className="card">
        <table>
          <thead><tr><th>الاسم</th><th>الهاتف</th><th>المدينة</th><th>السقف</th><th>إجراءات</th></tr></thead>
          <tbody>
            {customers.map(c => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong></td>
                <td>{c.phone}</td>
                <td>{c.city}</td>
                <td>{c.credit_limit} د.ل</td>
                <td>
                  <button className="btn" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setSelectedCustomer(c)}>
                    كشف حساب
                  </button>
                </td>
              </tr>
            ))}
            {customers.length === 0 && <tr><td colSpan="5" style={{textAlign:'center', color: 'var(--text-muted)'}}>لا يوجد زبائن</td></tr>}
          </tbody>
        </table>
      </div>

      {showCustomerModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>إضافة زبون جديد</h2>
            <form onSubmit={saveCustomer}>
              <div className="input-group"><label>الاسم</label><input required value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} /></div>
              <div className="input-group"><label>الهاتف</label><input value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} /></div>
              <div className="input-group"><label>المدينة</label><input value={newCustomer.city} onChange={e => setNewCustomer({...newCustomer, city: e.target.value})} /></div>
              <div className="input-group"><label>السقف المالي</label><input type="number" value={newCustomer.limit} onChange={e => setNewCustomer({...newCustomer, limit: e.target.value})} /></div>
              <button type="submit" className="btn" style={{width:'100%', justifyContent: 'center'}} disabled={loading}>حفظ</button>
              <button type="button" onClick={() => setShowCustomerModal(false)} style={{width:'100%', marginTop:'10px', padding:'12px', background:'transparent', border:'1px solid var(--border)', borderRadius:'10px', cursor:'pointer', color: 'var(--text-main)'}}>إلغاء</button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
