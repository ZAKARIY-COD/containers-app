import { useState } from 'react'
import { supabase } from '../supabaseClient'

const DEFAULT_TENANT_ID = '00000000-0000-0000-0000-000000000001'

export default function CollectPayment({ customer, onClose, onSuccess }) {
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    
    const { error } = await supabase.from('payments').insert([{
      tenant_id: DEFAULT_TENANT_ID,
      customer_id: customer.id,
      amount: Number(amount)
    }])

    if (error) {
      alert(error.message)
    } else {
      alert('تم تسجيل الدفعة بنجاح!')
      onSuccess()
    }
    setLoading(false)
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>تحصيل دفعة من: {customer.name}</h2>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>المبلغ المستلم (د.ل)</label>
            <input 
              type="number" 
              required 
              value={amount} 
              onChange={e => setAmount(e.target.value)} 
              placeholder="0.00"
            />
          </div>
          <button type="submit" className="btn btn-green" style={{width:'100%', justifyContent: 'center'}} disabled={loading}>
            {loading ? 'جاري التسجيل...' : 'تسجيل الدفعة'}
          </button>
          <button type="button" onClick={onClose} style={{width:'100%', marginTop:'10px', padding:'12px', background:'transparent', border:'1px solid var(--border)', borderRadius:'10px', cursor:'pointer', color: 'var(--text-main)'}}>
            إلغاء
          </button>
        </form>
      </div>
    </div>
  )
}
