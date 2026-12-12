import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import POS from './POS'

const DEFAULT_TENANT_ID = '00000000-0000-0000-0000-000000000001'

export default function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  
  // الوضع الداكن
  const [darkMode, setDarkMode] = useState(false)

  // حالة البحث
  const [searchQuery, setSearchQuery] = useState('')

  const [currentPage, setCurrentPage] = useState('dashboard')
  const [containers, setContainers] = useState([])
  const [selectedContainer, setSelectedContainer] = useState(null)
  const [containerItems, setContainerItems] = useState([])
  const [customers, setCustomers] = useState([])
  const [allItems, setAllItems] = useState([])
  const [invoices, setInvoices] = useState([])

  // Modals
  const [showContainerModal, setShowContainerModal] = useState(false)
  const [showItemModal, setShowItemModal] = useState(false)
  const [showCustomerModal, setShowCustomerModal] = useState(false)

  // Forms
  const [newContainer, setNewContainer] = useState({ number: '' })
  const [newItem, setNewItem] = useState({ name: '', cartons: '', fob: '', sell: '', weight: '' })
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', city: '', limit: 0 })

  useEffect(() => {
    // تفعيل الوضع الداكن
    if (darkMode) {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
  }, [darkMode])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSession(session))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      fetchContainers()
      fetchCustomers()
      fetchAllItems()
      fetchInvoices()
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

  const fetchAllItems = async () => {
    const { data } = await supabase.from('items').select('*')
    setAllItems(data || [])
  }

  const fetchInvoices = async () => {
    const { data } = await supabase.from('invoices').select('*').order('created_at', { ascending: false })
    setInvoices(data || [])
  }

  const fetchContainerItems = async (containerId) => {
    const { data } = await supabase.from('items').select('*').eq('container_id', containerId)
    setContainerItems(data || [])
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
    const { error } = await supabase.from('containers').insert([{ number: newContainer.number, tenant_id: DEFAULT_TENANT_ID }])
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
      fetchContainerItems(selectedContainer.id)
      fetchAllItems()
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

  const openContainer = (container) => {
    setSelectedContainer(container)
    fetchContainerItems(container.id)
  }

  // تصفية البيانات بناءً على البحث
  const filteredContainers = containers.filter(c => c.number.toLowerCase().includes(searchQuery.toLowerCase()))
  const filteredCustomers = customers.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))

  if (!session) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h1>🚢 المنظومة</h1>
          {errorMsg && <p style={{ color: 'red', marginBottom: '15px' }}>{errorMsg}</p>}
          <form onSubmit={handleAuth}>
            <input type="email" placeholder="البريد الإلكتروني" value={email} onChange={e => setEmail(e.target.value)} required />
            <input type="password" placeholder="كلمة المرور" value={password} onChange={e => setPassword(e.target.value)} required />
            <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center' }}>{isLogin ? 'تسجيل الدخول' : 'إنشاء حساب'}</button>
          </form>
          <p style={{ marginTop: '20px', cursor: 'pointer', color: 'var(--primary)', fontWeight: 'bold' }} onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'حساب جديد؟' : 'لديك حساب؟'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="brand">
          <div className="brand-icon">🚢</div>
          <h2>المنظومة</h2>
        </div>
        <div className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => { setCurrentPage('dashboard'); setSelectedContainer(null); }}>📊 لوحة التحكم</div>
        <div className={`nav-item ${currentPage === 'containers' ? 'active' : ''}`} onClick={() => { setCurrentPage('containers'); setSelectedContainer(null); }}>📦 الحاويات</div>
        <div className={`nav-item ${currentPage === 'customers' ? 'active' : ''}`} onClick={() => setCurrentPage('customers')}>👥 الزبائن</div>
        <div className={`nav-item ${currentPage === 'pos' ? 'active' : ''}`} onClick={() => setCurrentPage('pos')}>🛒 نقطة البيع</div>
        <div className={`nav-item ${currentPage === 'invoices' ? 'active' : ''}`} onClick={() => setCurrentPage('invoices')}>📄 الفواتير</div>
        <button className="logout-btn" onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
      </div>

      <div className="main-content">
        {/* الهيدر مع البحث والوضع الداكن */}
        <div className="top-header">
          <h1>
            {currentPage === 'dashboard' && 'لوحة التحكم'}
            {currentPage === 'containers' && (selectedContainer ? `حاوية: ${selectedContainer.number}` : 'سجل الحاويات')}
            {currentPage === 'customers' && 'دليل الزبائن'}
            {currentPage === 'pos' && 'نقطة البيع'}
            {currentPage === 'invoices' && 'سجل الفواتير'}
          </h1>
          <div className="header-actions">
            <div className="search-bar">
              <span>🔍</span>
              <input type="text" placeholder="بحث سريع..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <button className="theme-toggle" onClick={() => setDarkMode(!darkMode)}>
              {darkMode ? '☀️' : '🌙'}
            </button>
          </div>
        </div>

        {/* لوحة التحكم */}
        {currentPage === 'dashboard' && (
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
              <p style={{ fontSize: '28px', fontWeight: '800' }}>{invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0).toLocaleString('ar-LY')} <span style={{fontSize:'14px'}}>د.ل</span></p>
            </div>
            <div className="card" style={{ borderTop: '4px solid var(--danger)' }}>
              <h3 style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '10px' }}>إجمالي الزبائن</h3>
              <p style={{ fontSize: '28px', fontWeight: '800' }}>{customers.length}</p>
            </div>
          </div>
        )}

        {/* الحاويات */}
        {currentPage === 'containers' && !selectedContainer && (
          <>
            <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setShowContainerModal(true)}>➕ استيراد حاوية</button>
            </div>
            <div className="card">
              <table>
                <thead><tr><th>رقم الحاوية</th><th>تاريخ الإضافة</th><th>الإجراءات</th></tr></thead>
                <tbody>
                  {filteredContainers.map(c => (
                    <tr key={c.id}>
                      <td><strong>{c.number}</strong></td>
                      <td>{new Date(c.created_at).toLocaleDateString('ar-LY')}</td>
                      <td><button className="btn" style={{padding: '6px 12px', fontSize: '12px'}} onClick={() => openContainer(c)}>فتح</button></td>
                    </tr>
                  ))}
                  {filteredContainers.length === 0 && <tr><td colSpan="3" style={{textAlign:'center', color: 'var(--text-muted)'}}>لا توجد حاويات</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* تفاصيل الحاوية */}
        {currentPage === 'containers' && selectedContainer && (
          <>
            <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn" onClick={() => setShowItemModal(true)}>➕ إضافة صنف</button>
              <button className="btn" style={{background:'var(--text-muted)', boxShadow:'none'}} onClick={() => setSelectedContainer(null)}>عودة</button>
            </div>
            <div className="card">
              <table>
                <thead><tr><th>الصنف</th><th>الكراتين</th><th>FOB</th><th>سعر البيع</th></tr></thead>
                <tbody>
                  {containerItems.map(i => (
                    <tr key={i.id}>
                      <td><strong>{i.name}</strong></td>
                      <td>{i.cartons}</td>
                      <td>{i.fob_value} د.ل</td>
                      <td>{i.sell_price_carton} د.ل</td>
                    </tr>
                  ))}
                  {containerItems.length === 0 && <tr><td colSpan="4" style={{textAlign:'center', color: 'var(--text-muted)'}}>لا توجد أصناف</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* نقطة البيع */}
        {currentPage === 'pos' && (
          <POS 
            containers={containers} 
            customers={customers} 
            items={allItems} 
            onSaleComplete={() => { fetchAllItems(); fetchInvoices(); fetchContainerItems(selectedContainer?.id); }}
          />
        )}

        {/* الزبائن */}
        {currentPage === 'customers' && (
          <>
            <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setShowCustomerModal(true)}>➕ إضافة زبون</button>
            </div>
            <div className="card">
              <table>
                <thead><tr><th>الاسم</th><th>الهاتف</th><th>المدينة</th><th>السقف</th></tr></thead>
                <tbody>
                  {filteredCustomers.map(c => (
                    <tr key={c.id}>
                      <td><strong>{c.name}</strong></td>
                      <td>{c.phone}</td>
                      <td>{c.city}</td>
                      <td>{c.credit_limit} د.ل</td>
                    </tr>
                  ))}
                  {filteredCustomers.length === 0 && <tr><td colSpan="4" style={{textAlign:'center', color: 'var(--text-muted)'}}>لا يوجد زبائن</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* الفواتير */}
        {currentPage === 'invoices' && (
          <div className="card">
            <table>
              <thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الإجمالي</th></tr></thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id}>
                    <td><strong>{inv.number}</strong></td>
                    <td>{new Date(inv.created_at).toLocaleDateString('ar-LY')}</td>
                    <td style={{color: 'var(--success)', fontWeight: 'bold'}}>{inv.total} د.ل</td>
                  </tr>
                ))}
                {invoices.length === 0 && <tr><td colSpan="3" style={{textAlign:'center', color: 'var(--text-muted)'}}>لا توجد فواتير</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {showContainerModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>استيراد حاوية</h2>
            <form onSubmit={saveContainer}>
              <div className="input-group"><label>رقم الحاوية</label><input required value={newContainer.number} onChange={e => setNewContainer({number: e.target.value})} placeholder="MSCU-XXXXX" /></div>
              <button type="submit" className="btn" style={{width:'100%', justifyContent: 'center'}} disabled={loading}>{loading ? 'جاري الحفظ...' : 'حفظ'}</button>
              <button type="button" onClick={() => setShowContainerModal(false)} style={{width:'100%', marginTop:'10px', padding:'12px', background:'transparent', border:'1px solid var(--border)', borderRadius:'10px', cursor:'pointer', fontWeight:'bold', color: 'var(--text-main)'}}>إلغاء</button>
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
              <button type="submit" className="btn" style={{width:'100%', justifyContent: 'center'}} disabled={loading}>{loading ? 'جاري الحفظ...' : 'حفظ الصنف'}</button>
              <button type="button" onClick={() => setShowItemModal(false)} style={{width:'100%', marginTop:'10px', padding:'12px', background:'transparent', border:'1px solid var(--border)', borderRadius:'10px', cursor:'pointer', fontWeight:'bold', color: 'var(--text-main)'}}>إلغاء</button>
            </form>
          </div>
        </div>
      )}

      {showCustomerModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>إضافة زبون جديد</h2>
            <form onSubmit={saveCustomer}>
              <div className="input-group"><label>الاسم</label><input required value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} /></div>
              <div className="input-group"><label>الهاتف</label><input value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} /></div>
              <div className="input-group"><label>المدينة</label><input value={newCustomer.city} onChange={e => setNewCustomer({...newCustomer, city: e.target.value})} /></div>
              <div className="input-group"><label>السقف المالي</label><input type="number" value={newCustomer.limit} onChange={e => setNewCustomer({...newCustomer, limit: e.target.value})} /></div>
              <button type="submit" className="btn" style={{width:'100%', justifyContent: 'center'}} disabled={loading}>{loading ? 'جاري الحفظ...' : 'حفظ'}</button>
              <button type="button" onClick={() => setShowCustomerModal(false)} style={{width:'100%', marginTop:'10px', padding:'12px', background:'transparent', border:'1px solid var(--border)', borderRadius:'10px', cursor:'pointer', fontWeight:'bold', color: 'var(--text-main)'}}>إلغاء</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
