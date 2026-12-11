import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function App() {
  const [status, setStatus] = useState('جاري الاتصال بقاعدة البيانات...')
  const [categories, setCategories] = useState([])
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    async function fetchData() {
      try {
        // محاولة جلب التصنيفات من جدول categories
        const { data, error } = await supabase.from('categories').select('*')
        
        if (error) throw error
        
        setCategories(data || [])
        setStatus('تم الاتصال بقاعدة البيانات بنجاح! ✅')
      } catch (error) {
        console.error(error)
        setStatus('فشل الاتصال بقاعدة البيانات ❌')
        setErrorMsg(error.message)
      }
    }
    fetchData()
  }, [])

  return (
    <div className="container" style={{direction: 'rtl'}}>
      <h1>🚢 منظومة إدارة الحاويات</h1>
      <div className={`status ${status.includes('بنجاح') ? 'success' : status.includes('فشل') ? 'error' : ''}`}>
        {status}
      </div>
      
      {errorMsg && <p style={{ color: 'red', fontSize: '14px' }}>الخطأ: {errorMsg}</p>}

      {categories.length > 0 ? (
        <>
          <h2>التصنيفات المسجلة في قاعدة البيانات:</h2>
          <ul>
            {categories.map(cat => (
              <li key={cat.id} style={{justifyContent: 'flex-start'}}>
                <span style={{ fontSize: '24px' }}>{cat.icon}</span>
                <strong>{cat.name}</strong>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p style={{ color: '#64748b' }}>تم الاتصال، ولكن لا توجد بيانات (أو أن الحماية RLS تمنع العرض لأننا لم نسجل الدخول بعد).</p>
      )}
    </div>
  )
}

export default App
