import { useState } from 'react'
import { supabase } from '../supabaseClient'

const DEFAULT_TENANT_ID = '00000000-0000-0000-0000-000000000001'

export default function Containers({ containers, fetchContainers, fetchAllItems, items, setItems }) {
  const [showContainerModal, setShowContainerModal] = useState(false)
  const [showItemModal, setShowItemModal] = useState(false)
  const [selectedContainer, setSelectedContainer] = useState(null)
  const [containerItems, setContainerItems] = useState([])
  
  const [newContainer, setNewContainer] = useState({ number: '' })
  const [newItem, setNewItem] = useState({ name: '', cartons: '', fob: '', sell: '', weight: '' })
  const [loading, setLoading] = useState(false)

  const fetchContainerItems = async (containerId) => {
    const { data } = await supabase.from('items').select('*').eq('container_id', containerId)
    setContainerItems(data || [])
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

  const openContainer = (container) => {
    setSelectedContainer(container)
    fetchContainerItems(container.id)
  }

  return (
    <>
      {!selectedContainer ? (
        <>
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => setShowContainerModal(true)}>➕ استيراد حاوية</button>
          </div>
          <div className="card">
            <table>
              <thead><tr><th>رقم الحاوية</th><th>تاريخ الإضافة</th><th>الإجراءات</th></tr></thead>
              <tbody>
                {containers.map(c => (
                  <tr key={c.id}>
                    <td><strong>{c.number}</strong></td>
                    <td>{new Date(c.created_at).toLocaleDateString('ar-LY')}</td>
                    <td><button className="btn" style={{padding: '6px 12px', fontSize: '12px'}} onClick={() => openContainer(c)}>فتح</button></td>
                  </tr>
                ))}
                {containers.length === 0 && <tr><td colSpan="3" style={{textAlign:'center', color: 'var(--text-muted)'}}>لا توجد حاويات</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button className="btn" onClick={() => setShowItemModal(true)}>➕ إضافة صنف</button>
            <button className="btn" style={{background:'var(--text-muted)', boxShadow:'none'}} onClick={() => setSelectedContainer(null)}>عودة</button>
          </div>
          <div className="card">
            <h3>أصناف الحاوية: {selectedContainer.number}</h3>
            <table style={{marginTop: '15px'}}>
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

      {/* Modal إضافة حاوية */}
      {showContainerModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>استيراد حاوية</h2>
            <form onSubmit={saveContainer}>
              <div className="input-group"><label>رقم الحاوية</label><input required value={newContainer.number} onChange={e => setNewContainer({number: e.target.value})} /></div>
              <button type="submit" className="btn" style={{width:'100%', justifyContent: 'center'}} disabled={loading}>حفظ</button>
              <button type="button" onClick={() => setShowContainerModal(false)} style={{width:'100%', marginTop:'10px', padding:'12px', background:'transparent', border:'1px solid var(--border)', borderRadius:'10px', cursor:'pointer', color: 'var(--text-main)'}}>إلغاء</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal إضافة صنف */}
      {showItemModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>إضافة صنف للحاوية {selectedContainer?.number}</h2>
            <form onSubmit={saveItem}>
              <div className="input-group"><label>اسم الصنف</label><input required value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} /></div>
              <div className="input-group"><label>عدد الكراتين</label><input type="number" required value={newItem.cartons} onChange={e => setNewItem({...newItem, cartons: e.target.value})} /></div>
              <div className="input-group"><label>قيمة FOB</label><input type="number" required value={newItem.fob} onChange={e => setNewItem({...newItem, fob: e.target.value})} /></div>
              <div className="input-group"><label>سعر البيع</label><input type="number" required value={newItem.sell} onChange={e => setNewItem({...newItem, sell: e.target.value})} /></div>
              <button type="submit" className="btn" style={{width:'100%', justifyContent: 'center'}} disabled={loading}>حفظ الصنف</button>
              <button type="button" onClick={() => setShowItemModal(false)} style={{width:'100%', marginTop:'10px', padding:'12px', background:'transparent', border:'1px solid var(--border)', borderRadius:'10px', cursor:'pointer', color: 'var(--text-main)'}}>إلغاء</button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
