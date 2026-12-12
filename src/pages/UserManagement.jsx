import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*')
    setUsers(data || [])
    setLoading(false)
  }

  if (loading) return <div className="card">جاري تحميل المستخدمين...</div>

  return (
    <div className="card">
      <h3 style={{ marginBottom: '15px' }}>إدارة المستخدمين والصلاحيات</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '13px' }}>
        ملاحظة: لإضافة مستخدم جديد، يجب أن يقوم بتسجيل حساب من شاشة الدخول أولاً. ثم يمكنك تعديل صلاحياته من هنا.
      </p>
      
      <table>
        <thead>
          <tr>
            <th>البريد الإلكتروني / الاسم</th>
            <th>الصلاحيات الحالية</th>
            <th>الإجراءات</th>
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
              <td>
                {!u.role?.is_owner && (
                  <button 
                    className="btn" 
                    style={{ padding: '5px 10px', fontSize: '12px' }}
                    onClick={() => alert('للتعديل، يرجى تغيير الصلاحيات مباشرة من قاعدة البيانات (سنطور هذه الشاشة لاحقاً)')}
                  >
                    تعديل
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
