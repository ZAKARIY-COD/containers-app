import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const DEFAULT_TENANT_ID = '00000000-0000-0000-0000-000000000001'

export default function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  
  const [currentPage, setCurrentPage] = useState('containers')
  const [containers, setContainers] = useState([])
  const [selectedContainer, setSelectedContainer] = useState(null)
  const [customers, setCustomers] = useState([])

  // Modals state
  const [showContainerModal, setShowContainerModal] = useState(false)
  const [showItemModal, setShowItemModal] = useState(false)
  const [showCustomerModal, setShowCustomerModal] = useState(false)

  // Form states
  const [newContainer, setNewContainer] = useState({ number: '' })
  const [newItem, setNewItem] = useState({ name: '', cartons: '', fob: '', sell: '', weight: '' })
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', city: '', limit: 0 })

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSession(session))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      fetchContainers()
      fetchCustomers()
    }
  }, [session])

  const fetchContainers = async () => {
    const { data } = await supabase.from('containers').select('*').order('created_at', { ascending: false })
    setContainers(data || [])
  }

  const fetchCustomers = async () => {
    const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false })
    setCustomers(data || [])
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        alert('تم إنشاء الحساب! يرجى الدخول.')
        setIsLogin(true)
      }
    } catch (error) {
      setErrorMsg(error.message)
    } finally {
      setLoading(false)
    }
  }

  const saveContainer = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from('containers').insert([{
      number: newContainer.number, tenant_id: DEFAULT_TENANT_ID
    }])
    if (error) alert(error.message)
    else {
      setShowContainerModal(false)
      setNewContainer({ number: '' })
      fetchContainers()
    }
    setLoading(false)
  }

  const saveItem = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from('items').insert([{
      container_id: selectedContainer.id,
      tenant_id: DEFAULT_TENANT_ID,
      name: newItem.name,
      cartons: Number(newItem.cartons),
      fob_value: Number(newItem.fob),
      sell_price_carton: Number(newItem.sell),
      weight_per_carton: newItem.weight ? Number(newItem.weight) : null
    }])
    if (error) alert(error.message)
    else {
      setShowItemModal(false)
      setNewItem({ name: '', cartons: '', fob: '', sell: '', weight: '' })
      fetchContainerDetails(selectedContainer.id)
    }
    setLoading(false)
  }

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

  const fetchContainerDetails = async (id) => {
    const { data: items } = await supabase.from('items').select('*').eq('container_id', id)
    const updated = { ...containers.find(c => c.id === id), items: items || [] }
    setSelectedContainer(updated)
  }

  if (!session) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h1>🚢 المنظومة</h1>
          {errorMsg && <p style={{ color: 'red' }}>{errorMsg}</p>}
          <form onSubmit={handleAuth}>
            <input type="email" placeholder="البريد الإلكتروني" value={email} onChange={e => setEmail(e.target.value)} required />
            <input type="password" placeholder="كلمة المرور" value={password} onChange={e => setPassword(e.target.value)} required />
            <button type="submit" className="btn" style={{ width: '100%' }}>{isLogin ? 'دخول' : 'إنشاء حساب'}</button>
          </form>
          <p style={{ marginTop: '15px', cursor: 'pointer', color: '#2563eb' }} onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'حساب جديد؟' : 'لديك حساب؟'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-container">
      <div className="sidebar">
        <h2>🚢 المنظومة</h2>
        <div className={`nav-item ${currentPage === 'containers' ? 'active' : ''}`} onClick={() => { setCurrentPage('containers'); setSelectedContainer(null); }}>📦 الحاويات</div>
        <div className={`nav-item ${currentPage === 'customers' ? 'active' : ''}`} onClick={() => setCurrentPage('customers')}>👥 الزبائن</div>
        <button className="logout-btn" onClick={() => supabase.auth.signOut()}>خروج</button>
      </div>

      <div className="main-content">
        {currentPage === 'containers' && !selectedContainer && (
          <>
            <div className="header">
              <h1>سجل الحاويات</h1>
              <button className="btn" onClick={() => setShowContainerModal(true)}>➕ حاوية جديدة</button>
            </div>
            <div className="card">
              <table>
                <thead><tr><th>الرقم</th><th>الأصناف</th><th>التاريخ</th><th>إجراء</th></tr></thead>
                <tbody>
                  {containers.map(c => (
                    <tr key={c.id}>
                      <td><strong>{c.number}</strong></td>
                      <td>...</td>
                      <td>{new Date(c.created_at).toLocaleDateString('ar-LY')}</td>
                      <td><button className="btn" style={{padding: '5px 10px'}} onClick={() => { fetchContainerDetails(c.id); }}>فتح</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {currentPage === 'containers' && selectedContainer && (
          <>
            <div className="header">
              <h1>حاوية: {selectedContainer.number}</h1>
              <button className="btn" onClick={() => setShowItemModal(true)}>➕ إضافة صنف</button>
            </div>
            <div className="card">
              <table>
                <thead><tr><th>الصنف</th><th>الكراتين</th><th>FOB</th><th>سعر البيع</th></tr></thead>
                <tbody>
                  {selectedContainer.items?.map(i => (
                    <tr key={i.id}><td>{i.name}</td><td>{i.cartons}</td><td>{i.fob_value} د.ل</td><td>{i.sell_price_carton} د.ل</td></tr>
                  ))}
                  {(!selectedContainer.items || selectedContainer.items.length === 0) && <tr><td colSpan="4" style={{textAlign:'center'}}>لا أصناف</td></tr>}
                </tbody>
              </table>
            </div>
            <button className="btn" style={{background:'#64748b'}} onClick={() => setSelectedContainer(null)}>عودة للحاويات</button>
          </>
        )}

        {currentPage === 'customers' && (
          <>
            <div className="header">
              <h1>الزبائن</h1>
              <button className="btn" onClick={() => setShowCustomerModal(true)}>➕ زبون جديد</button>
            </div>
            <div className="card">
              <table>
                <thead><tr><th>الاسم</th><th>الهاتف</th><th>السقف</th></tr></thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c.id}><td>{c.name}</td><td>{c.phone}</td><td>{c.credit_limit} د.ل</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {showContainerModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>حاوية جديدة</h2>
            <form onSubmit={saveContainer}>
              <div className="input-group"><label>رقم الحاوية</label><input required value={newContainer.number} onChange={e => setNewContainer({number: e.target.value})} /></div>
              <button type="submit" className="btn" style={{width:'100%'}}>حفظ</button>
              <button type="button" onClick={() => setShowContainerModal(false)} style={{width:'100%', marginTop:'10px', padding:'10px'}}>إلغاء</button>
            </form>
          </div>
        </div>
      )}

      {showItemModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>إضافة صنف</h2>
            <form onSubmit={saveItem}>
              <div className="input-group"><label>اسم الصنف</label><input required value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} /></div>
              <div className="input-group"><label>عدد الكراتين</label><input type="number" required value={newItem.cartons} onChange={e => setNewItem({...newItem, cartons: e.target.value})} /></div>
              <div className="input-group"><label>قيمة FOB</label><input type="number" required value={newItem.fob} onChange={e => setNewItem({...newItem, fob: e.target.value})} /></div>
              <div className="input-group"><label>سعر البيع للكرتون</label><input type="number" required value={newItem.sell} onChange={e => setNewItem({...newItem, sell: e.target.value})} /></div>
              <button type="submit" className="btn" style={{width:'100%'}}>حفظ الصنف</button>
              <button type="button" onClick={() => setShowItemModal(false)} style={{width:'100%', marginTop:'10px', padding:'10px'}}>إلغاء</button>
            </form>
          </div>
        </div>
      )}

      {showCustomerModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>زبون جديد</h2>
            <form onSubmit={saveCustomer}>
              <div className="input-group"><label>الاسم</label><input required value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} /></div>
              <div className="input-group"><label>الهاتف</label><input value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} /></div>
              <div className="input-group"><label>السقف المالي</label><input type="number" value={newCustomer.limit} onChange={e => setNewCustomer({...newCustomer, limit: e.target.value})} /></div>
              <button type="submit" className="btn" style={{width:'100%'}}>حفظ الزبون</button>
              <button type="button" onClick={() => setShowCustomerModal(false)} style={{width:'100%', marginTop:'10px', padding:'10px'}}>إلغاء</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
