import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  
  // حالة النموذج
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [permissions, setPermissions] = useState({
    dashboard: false,
    containers: false,
    customers: false,
    pos: true,
    invoices: false,
    reports: false,
    aging: false
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*')
    setUsers(data || [])
    setLoading(false)
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    // بناء مصفوفة الصلاحيات
    const pages = Object.keys(permissions).filter(key => permissions[key] === true)
    const roleJson = { is_owner: false, pages: pages }

    // استدعاء دالة إنشاء المستخدم مع تحويل الصلاحيات إلى نص
    const { error } = await supabase.rpc('create_new_user', {
      p_username: username,
      p_password: password,
      p_permissions_text: JSON.stringify(roleJson) // تحويل إلى نص
    })

    if (error) {
      alert('خطأ: ' + error.message)
    } else {
      alert('تم إنشاء المستخدم بنجاح!')
      setShowModal(false)
      setUsername('')
      setPassword('')
      setPermissions({ dashboard: false, containers: false, customers: false, pos: true, invoices: false, reports: false, aging: false })
      fetchUsers()
    }
    setSubmitting(false)
  }

  const togglePermission = (key) => {
    setPermissions({ ...permissions, [key]: !permissions[key] })
  }

  if (loading) return <div className="card">جاري تحميل المستخدمين...</div>

  return (
    <>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3>إدارة المستخدمين والصلاحيات</h3>
          <button className="btn" onClick={() => setShowModal(true)}>➕ إضافة مستخدم</button>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>اسم المستخدم</th>
              <th>الصلاحيات الحالية</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td><strong>{u.full_name || 'مستخدم'}</strong></td>
                <td>
                  {u.role?.is_owner ? (
                    <span style={{ color: '#f59e0b', fontWeight: 'bold' }}>مالك (كل الصلاحيات)</span>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                      {u.role?.pages?.map(p => (
                        <span key={p} style={{ background: 'var(--bg-main)', padding: '3px 8px', borderRadius: '4px', fontSize: '11px' }}>
                          {p === 'pos' ? 'نقطة بيع' : p === 'customers' ? 'زبائن' : p === 'reports' ? 'تقارير' : p === 'invoices' ? 'فواتير' : p === 'containers' ? 'حاويات' : p === 'dashboard' ? 'لوحة تحكم' : p === 'aging' ? 'ديون' : p}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* نافذة إضافة مستخدم */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>إضافة مستخدم جديد</h2>
            <form onSubmit={handleCreateUser}>
              <div className="input-group">
                <label>اسم المستخدم</label>
                <input type="text" required value={username} onChange={e => setUsername(e.target.value)} placeholder="مثال: saleh" />
              </div>
              <div className="input-group">
                <label>كلمة المرور</label>
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور" />
              </div>
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>الصلاحيات (مربعات الاختيار)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={permissions.dashboard} onChange={() => togglePermission('dashboard')} />
                    لوحة التحكم
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={permissions.containers} onChange={() => togglePermission('containers')} />
                    الحاويات
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={permissions.customers} onChange={() => togglePermission('customers')} />
                    الزبائن
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={permissions.pos} onChange={() => togglePermission('pos')} />
                    نقطة البيع
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={permissions.invoices} onChange={() => togglePermission('invoices')} />
                    الفواتير
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={permissions.reports} onChange={() => togglePermission('reports')} />
                    التقارير
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={permissions.aging} onChange={() => togglePermission('aging')} />
                    أعمار الديون
                  </label>
                </div>
              </div>

              <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center' }} disabled={submitting}>
                {submitting ? 'جاري الإنشاء...' : 'إنشاء المستخدم'}
              </button>
              <button type="button" onClick={() => setShowModal(false)} style={{ width: '100%', marginTop: '10px', padding: '10px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-main)' }}>
                إلغاء
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
