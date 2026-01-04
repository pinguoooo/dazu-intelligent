import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Plus, Trash2, Layers, Settings2, X, ChevronDown, ChevronRight, UserPlus, Edit, Power, ArrowUpDown } from 'lucide-react';
import axios from 'axios';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const ProductsPage = () => {
    const [activeTab, setActiveTab] = useState('products');
    const [products, setProducts] = useState([]); // SPU with nested SKUs
    const [materials, setMaterials] = useState([]);
    const [showSPUModal, setShowSPUModal] = useState(false);
    const [showSKUModal, setShowSKUModal] = useState(false);
    const [showMaterialModal, setShowMaterialModal] = useState(false);
    const [materialSort, setMaterialSort] = useState({ key: 'code', order: 'asc' });
    const navigate = useNavigate();
    const [categories, setCategories] = useState([]);
    const [productTags, setProductTags] = useState([]);
    const [showCategoryManager, setShowCategoryManager] = useState(false);
    const [showTagManager, setShowTagManager] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [newTagName, setNewTagName] = useState('');

    // Modification state
    const [editMode, setEditMode] = useState(false);
    const [currentId, setCurrentId] = useState(null);

    const [newSPU, setNewSPU] = useState({ name: '', category: '石刻复刻', tags: '', images: [], product_type: 'PHYSICAL' });
    const [newSKU, setNewSKU] = useState({
        spu_id: null, sku_name: '', cost: 0, price: 0, unit: '件',
        labor: [{ role_level: '石初匠', hours: 1, hourly_rate: 20 }],
        selectedMaterials: [],
        tags: ''
    });
    const [newMaterial, setNewMaterial] = useState({ code: '', name: '', type: 'Raw', spec: '', unit: '', price: 0, stock: 0, usage_type: '', usage_notes: '' });

    const [expandedSpus, setExpandedSpus] = useState({});

    useEffect(() => {
        fetchData();
        fetchCategories();
        fetchProductTags();
    }, [activeTab, materialSort]);

    const fetchCategories = async () => {
        try {
            const res = await axios.get(`${API_BASE}/products/categories`);
            setCategories(res.data);
        } catch (err) {
            console.error('Error fetching categories', err);
        }
    };

    const fetchProductTags = async () => {
        try {
            const res = await axios.get(`${API_BASE}/products/tags`);
            setProductTags(res.data);
        } catch (err) {
            console.error('Error fetching tags', err);
        }
    };

    const handleAddCategory = async () => {
        if (!newCategoryName.trim()) return;
        try {
            await axios.post(`${API_BASE}/products/categories`, { name: newCategoryName.trim() });
            setNewCategoryName('');
            fetchCategories();
        } catch (err) {
            alert('分类已存在或添加失败');
        }
    };

    const handleDeleteCategory = async (id) => {
        if (!window.confirm('确定删除此分类吗？不会影响已有关联产品。')) return;
        try {
            await axios.delete(`${API_BASE}/products/categories/${id}`);
            fetchCategories();
        } catch (err) {
            alert('删除失败');
        }
    };

    const handleAddTag = async () => {
        if (!newTagName.trim()) return;
        try {
            await axios.post(`${API_BASE}/products/tags`, { name: newTagName.trim() });
            setNewTagName('');
            fetchProductTags();
        } catch (err) {
            alert('添加失败');
        }
    };

    const handleDeleteTag = async (id) => {
        if (!window.confirm('确定删除此标签吗？')) return;
        try {
            await axios.delete(`${API_BASE}/products/tags/${id}`);
            fetchProductTags();
        } catch (err) {
            alert('删除失败');
        }
    };

    const fetchData = async () => {
        try {
            const [prodRes, matRes] = await Promise.all([
                axios.get(`${API_BASE}/products`),
                axios.get(`${API_BASE}/materials?sortBy=${materialSort.key}&order=${materialSort.order}`)
            ]);
            setProducts(prodRes.data);
            setMaterials(matRes.data);
        } catch (err) {
            console.error('Error fetching data', err);
        }
    };

    const handleSortToggle = (key) => {
        if (materialSort.key === key) {
            if (materialSort.order === 'asc') {
                setMaterialSort({ key, order: 'desc' });
            } else {
                // Reset to default (code asc)
                setMaterialSort({ key: 'code', order: 'asc' });
            }
        } else {
            setMaterialSort({ key, order: 'asc' });
        }
    };

    const handleOpenSPUModal = (spu = null) => {
        if (spu) {
            setEditMode(true);
            setCurrentId(spu.id);
            setNewSPU({
                name: spu.name,
                category: spu.category,
                tags: spu.tags || '',
                images: spu.images || [],
                product_type: spu.product_type || 'PHYSICAL'
            });
        } else {
            setEditMode(false);
            setNewSPU({ name: '', category: categories.length > 0 ? categories[0].name : '', tags: '', images: [], product_type: 'PHYSICAL' });
        }
        setShowSPUModal(true);
    };

    const handleImageUpload = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        const formData = new FormData();
        files.forEach(file => formData.append('files', file));

        try {
            const res = await axios.post(`${API_BASE}/upload`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setNewSPU({ ...newSPU, images: [...newSPU.images, ...res.data.urls] });
        } catch (err) {
            alert('图片上传失败');
        }
    };

    const handleRemoveImage = (index) => {
        const updated = [...newSPU.images];
        updated.splice(index, 1);
        setNewSPU({ ...newSPU, images: updated });
    };

    const handleOpenSKUModal = (sku = null, spuId = null) => {
        if (sku) {
            setEditMode(true);
            setCurrentId(sku.id);
            setNewSKU({
                spu_id: sku.spu_id,
                sku_name: sku.sku_name,
                cost: sku.cost,
                price: sku.price,
                unit: sku.unit,
                tags: sku.tags || '',
                labor: sku.labor && sku.labor.length > 0 ? sku.labor : [{ role_level: '石初匠', hours: 1, hourly_rate: 20 }],
                selectedMaterials: sku.materials || []
            });
        } else {
            setEditMode(false);
            setNewSKU({
                spu_id: spuId,
                sku_name: '',
                cost: 0,
                price: 0,
                unit: '件',
                tags: '',
                labor: [{ role_level: '石初匠', hours: 1, hourly_rate: 20 }],
                selectedMaterials: []
            });
        }
        setShowSKUModal(true);
    };

    const handleSaveSPU = async () => {
        try {
            if (editMode) {
                await axios.patch(`${API_BASE}/products/spu/${currentId}`, newSPU);
            } else {
                await axios.post(`${API_BASE}/products/spu`, newSPU);
            }
            setShowSPUModal(false);
            fetchData();
            fetchCategories(); // Refresh categories list
        } catch (err) {
            alert('保存 SPU 失败');
        }
    };

    const handleSaveSKU = async () => {
        try {
            const payload = {
                ...newSKU,
                materials: newSKU.selectedMaterials.map(m => ({ material_id: m.material_id || m.id, quantity: m.quantity }))
            };
            if (editMode) {
                await axios.patch(`${API_BASE}/products/sku/${currentId}`, payload);
            } else {
                await axios.post(`${API_BASE}/products/sku`, payload);
            }
            setShowSKUModal(false);
            fetchData();
        } catch (err) {
            alert('保存 SKU 失败');
        }
    };

    const handleAddLaborRow = () => {
        setNewSKU({
            ...newSKU,
            labor: [...newSKU.labor, { role_level: '石初匠', hours: 1, hourly_rate: 20 }]
        });
    };

    const handleRemoveLaborRow = (index) => {
        const updated = [...newSKU.labor];
        updated.splice(index, 1);
        setNewSKU({ ...newSKU, labor: updated });
    };

    const handleLaborChange = (index, field, value) => {
        const updated = [...newSKU.labor];
        updated[index][field] = value;
        if (field === 'role_level') {
            if (value === '石艺师') updated[index].hourly_rate = 100;
            else if (value === '巧石工') updated[index].hourly_rate = 50;
            else updated[index].hourly_rate = 20;
        }
        setNewSKU({ ...newSKU, labor: updated });
    };

    const handleAddMaterialRow = () => {
        setNewSKU({
            ...newSKU,
            selectedMaterials: [...newSKU.selectedMaterials, { material_id: materials[0]?.id, quantity: 1 }]
        });
    };

    const handleRemoveMaterialRow = (index) => {
        const updated = [...newSKU.selectedMaterials];
        updated.splice(index, 1);
        setNewSKU({ ...newSKU, selectedMaterials: updated });
    };

    const handleMaterialChange = (index, field, value) => {
        const updated = [...newSKU.selectedMaterials];
        updated[index][field] = value;
        setNewSKU({ ...newSKU, selectedMaterials: updated });
    };

    const handleOpenMaterialModal = async (m = null) => {
        if (m) {
            setEditMode(true);
            setCurrentId(m.id);
            setNewMaterial({
                code: m.code || '',
                name: m.name || '',
                type: m.type || 'Raw',
                spec: m.spec || '',
                unit: m.unit || '',
                price: m.price || 0,
                stock: m.stock || 0,
                usage_type: m.usage_type || '',
                usage_notes: m.usage_notes || ''
            });
        } else {
            setEditMode(false);
            try {
                const res = await axios.get(`${API_BASE}/materials/next-code`);
                setNewMaterial({ code: res.data.nextCode, name: '', type: 'Raw', spec: '', unit: '', price: 0, stock: 0, usage_type: '', usage_notes: '' });
            } catch (err) {
                setNewMaterial({ code: '', name: '', type: 'Raw', spec: '', unit: '', price: 0, stock: 0, usage_type: '', usage_notes: '' });
            }
        }
        setShowMaterialModal(true);
    };

    const handleSaveMaterial = async () => {
        try {
            if (editMode) {
                await axios.patch(`${API_BASE}/materials/${currentId}`, newMaterial);
            } else {
                await axios.post(`${API_BASE}/materials`, newMaterial);
            }
            setShowMaterialModal(false);
            setNewMaterial({ code: '', name: '', type: 'Raw', spec: '', unit: '', price: 0, stock: 0, usage_type: '', usage_notes: '' });
            fetchData();
        } catch (err) {
            const msg = err.response?.data?.error || (editMode ? '修改物料失败' : '添加物料失败');
            alert(msg);
        }
    };

    const handleDeleteMaterial = async (id) => {
        if (!window.confirm('确定删除该物料吗？')) return;
        try {
            await axios.delete(`${API_BASE}/materials/${id}`);
            fetchData();
        } catch (err) {
            alert('删除物料失败');
        }
    };

    const handleDeleteSPU = async (id) => {
        if (!window.confirm('确定删除该产品系列吗？这将同时删除下属所有规格型号。')) return;
        try {
            await axios.delete(`${API_BASE}/products/spu/${id}`);
            fetchData();
        } catch (err) {
            alert('删除失败');
        }
    };

    const handleDeleteSKU = async (id) => {
        if (!window.confirm('确定删除该规格型号吗？')) return;
        try {
            await axios.delete(`${API_BASE}/products/sku/${id}`);
            fetchData();
        } catch (err) {
            alert('删除失败');
        }
    };

    const handleToggleSPUStatus = async (spu) => {
        const newStatus = spu.status === 'Active' ? 'Inactive' : 'Active';
        try {
            await axios.patch(`${API_BASE}/products/spu/${spu.id}/status`, { status: newStatus });
            fetchData();
        } catch (err) {
            alert('状态更新失败');
        }
    };

    const handleToggleSKUStatus = async (sku) => {
        const newStatus = sku.status === 'Listed' ? 'Delisted' : 'Listed';
        try {
            await axios.patch(`${API_BASE}/products/sku/${sku.id}/status`, { status: newStatus });
            fetchData();
        } catch (err) {
            alert('状态更新失败');
        }
    };

    const toggleSpu = (id) => {
        setExpandedSpus({ ...expandedSpus, [id]: !expandedSpus[id] });
    };

    return (
        <>
            <div className="animate-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <div>
                        <h1 style={{ fontSize: '1.8rem' }}>标准产品管理中心</h1>
                        <p style={{ color: 'var(--text-muted)' }}>管理 SPU / SKU 级产品体系与工时定额</p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button className="btn-primary" onClick={() => handleOpenMaterialModal()} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Layers size={18} /> 新作物料
                        </button>
                        <button className="btn-primary" onClick={() => handleOpenSPUModal()} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--accent)' }}>
                            <Plus size={18} /> 创建产品系列(SPU)
                        </button>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '30px', borderBottom: '1px solid var(--glass-border)', marginBottom: '24px' }}>
                    <div onClick={() => setActiveTab('products')} style={{ padding: '12px 4px', cursor: 'pointer', fontWeight: '600', color: activeTab === 'products' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === 'products' ? '3px solid var(--primary)' : 'none' }}>
                        产品体系 (SPU/SKU)
                    </div>
                    <div onClick={() => setActiveTab('materials')} style={{ padding: '12px 4px', cursor: 'pointer', fontWeight: '600', color: activeTab === 'materials' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === 'materials' ? '3px solid var(--primary)' : 'none' }}>
                        物料清单 (BOM)
                    </div>
                </div>

                {activeTab === 'products' ? (
                    <div className="glass-card">
                        {products.map(spu => (
                            <div key={spu.id} style={{ marginBottom: '20px', border: '1px solid #eee', borderRadius: '12px', overflow: 'hidden', opacity: spu.status === 'Inactive' ? 0.6 : 1 }}>
                                <div style={{ padding: '20px', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => toggleSpu(spu.id)}>
                                        {expandedSpus[spu.id] ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                                        <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: spu.status === 'Active' ? 'var(--primary)' : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', overflow: 'hidden' }} onClick={(e) => { e.stopPropagation(); navigate(`/products/${spu.id}`); }}>
                                            {spu.images && spu.images.length > 0 ? (
                                                <img src={`http://localhost:3001${spu.images[0]}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                                            ) : (
                                                <Package size={24} />
                                            )}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 'bold', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <span onClick={(e) => { e.stopPropagation(); navigate(`/products/${spu.id}`); }} style={{ cursor: 'pointer' }}>{spu.name}</span>
                                                {spu.product_type === 'DIGITAL' && (
                                                    <span style={{ fontSize: '0.7rem', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', padding: '2px 8px', borderRadius: '10px', fontWeight: 'normal' }}>
                                                        数字资产
                                                    </span>
                                                )}
                                                <Power size={14} style={{ cursor: 'pointer', color: spu.status === 'Active' ? '#52c41a' : '#94a3b8', marginLeft: '4px' }} onClick={(e) => { e.stopPropagation(); handleToggleSPUStatus(spu); }} title={spu.status === 'Active' ? '点击下架' : '点击上架'} />
                                            </div>
                                            <div style={{ fontSize: '0.8rem', color: '#666' }} onClick={(e) => { e.stopPropagation(); navigate(`/products/${spu.id}`); }}>{spu.category} | {spu.skus?.length || 0} 个规格型号 | {spu.status === 'Active' ? '启用中' : '已禁用'}</div>
                                        </div>
                                    </div>
                                    <button className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => handleOpenSKUModal(null, spu.id)}>
                                        + 添加型号(SKU)
                                    </button>
                                </div>

                                {expandedSpus[spu.id] && (
                                    <div style={{ padding: '20px', borderTop: '1px solid #eee' }}>
                                        {/* SPU Info Header with Images */}
                                        <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px dashed #eee' }}>
                                            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px' }}>
                                                {spu.images && spu.images.length > 0 ? (
                                                    spu.images.map((img, idx) => (
                                                        <div key={idx} style={{ width: '120px', height: '120px', borderRadius: '12px', overflow: 'hidden', flexShrink: 0, border: '1px solid #eee' }}>
                                                            <img src={`http://localhost:3001${img}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div style={{ width: '120px', height: '120px', borderRadius: '12px', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1', border: '1px solid #eee' }}>
                                                        <Package size={40} />
                                                    </div>
                                                )}
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <h4 style={{ marginBottom: '10px', color: '#1e293b' }}>产品系列说明</h4>
                                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                                    {spu.tags?.split(',').map(tag => tag.trim() && (
                                                        <span key={tag} style={{ fontSize: '0.75rem', background: '#f1f5f9', padding: '4px 12px', borderRadius: '20px', color: '#475569' }}>#{tag}</span>
                                                    ))}
                                                </div>
                                                <p style={{ marginTop: '12px', fontSize: '0.9rem', color: '#64748b' }}>分类：{spu.category}</p>
                                            </div>
                                        </div>

                                        {/* SKU Table */}
                                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                            <thead>
                                                <tr style={{ textAlign: 'left', fontSize: '0.8rem', color: '#666', borderBottom: '1px solid #eee' }}>
                                                    <th style={{ padding: '10px' }}>型号名称 / 标签</th>
                                                    <th>销售价</th>
                                                    <th>单位</th>
                                                    <th>人员/工时要求</th>
                                                    <th>所需物料</th>
                                                    <th>状态</th>
                                                    <th style={{ textAlign: 'right' }}>操作</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {(spu.skus || []).map(sku => (
                                                    <tr key={sku.id} style={{ borderBottom: '1px solid #f9f9f9', fontSize: '0.9rem', opacity: sku.status === 'Delisted' ? 0.6 : 1 }}>
                                                        <td style={{ padding: '12px' }}>
                                                            <div style={{ fontWeight: '500' }}>{sku.sku_name}</div>
                                                            <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                                                                {(sku.tags || '').split(',').filter(t => t).map((tag, i) => (
                                                                    <span key={i} style={{ fontSize: '10px', background: '#f0f0f0', padding: '2px 6px', borderRadius: '4px', color: '#666' }}>{tag}</span>
                                                                ))}
                                                            </div>
                                                        </td>
                                                        <td style={{ fontWeight: 'bold', color: 'var(--primary)' }}>¥{sku.price}</td>
                                                        <td>{sku.unit}</td>
                                                        <td style={{ padding: '8px 0' }}>
                                                            {(sku.labor || []).map((l, idx) => (
                                                                <div key={idx} className="tag" style={{ background: '#e3f2fd', color: '#1976d2', marginBottom: '4px', marginRight: '4px', display: 'inline-block' }}>
                                                                    {l.role_level}: {l.hours}h
                                                                </div>
                                                            ))}
                                                        </td>
                                                        <td style={{ padding: '8px 0', fontSize: '0.8rem', color: '#666' }}>
                                                            {(sku.materials || []).map((m, idx) => (
                                                                <div key={idx}>{m.name} x{m.quantity}{m.unit}</div>
                                                            ))}
                                                        </td>
                                                        <td>
                                                            <div onClick={() => handleToggleSKUStatus(sku)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                <span style={{ color: sku.status === 'Listed' ? '#52c41a' : '#faad14' }}>●</span>
                                                                {sku.status === 'Listed' ? '售卖中' : '已下架'}
                                                            </div>
                                                        </td>
                                                        <td style={{ textAlign: 'right' }}>
                                                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', alignItems: 'center' }}>
                                                                <button onClick={() => handleOpenSKUModal(sku)} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                    <Edit size={14} /> 修改
                                                                </button>
                                                                <button onClick={() => handleDeleteSKU(sku.id)} style={{ background: 'none', border: 'none', color: '#ff4d4f', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                    <Trash2 size={14} /> 删除
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="glass-card">
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid var(--bg-color)', textAlign: 'left' }}>
                                    <th style={{ padding: '15px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }} onClick={() => handleSortToggle('code')}>
                                            编码 <ArrowUpDown size={14} opacity={materialSort.key === 'code' ? 1 : 0.3} style={{ transform: materialSort.key === 'code' && materialSort.order === 'desc' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                                        </div>
                                    </th>
                                    <th>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }} onClick={() => handleSortToggle('name')}>
                                            物料名称 <ArrowUpDown size={14} opacity={materialSort.key === 'name' ? 1 : 0.3} style={{ transform: materialSort.key === 'name' && materialSort.order === 'desc' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                                        </div>
                                    </th>
                                    <th>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }} onClick={() => handleSortToggle('type')}>
                                            类型 <ArrowUpDown size={14} opacity={materialSort.key === 'type' ? 1 : 0.3} style={{ transform: materialSort.key === 'type' && materialSort.order === 'desc' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                                        </div>
                                    </th>
                                    <th>规格 / 单位</th>
                                    <th>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }} onClick={() => handleSortToggle('usage_type')}>
                                            用途分类 <ArrowUpDown size={14} opacity={materialSort.key === 'usage_type' ? 1 : 0.3} style={{ transform: materialSort.key === 'usage_type' && materialSort.order === 'desc' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                                        </div>
                                    </th>
                                    <th>相关备注 (BOM参考)</th>
                                    <th>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }} onClick={() => handleSortToggle('price')}>
                                                成本 <ArrowUpDown size={14} opacity={materialSort.key === 'price' ? 1 : 0.3} style={{ transform: materialSort.key === 'price' && materialSort.order === 'desc' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                                            </div>
                                            /
                                            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }} onClick={() => handleSortToggle('stock')}>
                                                库存 <ArrowUpDown size={14} opacity={materialSort.key === 'stock' ? 1 : 0.3} style={{ transform: materialSort.key === 'stock' && materialSort.order === 'desc' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                                            </div>
                                        </div>
                                    </th>
                                    <th style={{ textAlign: 'right', paddingRight: '15px' }}>操作</th>
                                </tr>
                            </thead>
                            <tbody>
                                {materials.map(m => (
                                    <tr key={m.id} style={{ borderBottom: '1px solid var(--bg-color)' }}>
                                        <td style={{ padding: '15px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{m.code}</td>
                                        <td style={{ fontWeight: '600' }}>{m.name}</td>
                                        <td><span className="tag" style={{ background: m.type === 'Raw' ? '#fff7e6' : '#f0f0f0' }}>{m.type === 'Raw' ? '材料' : '辅料'}</span></td>
                                        <td className="cell-max-w">
                                            <div className="marquee-on-hover"><span>{m.spec} / {m.unit}</span></div>
                                        </td>
                                        <td className="cell-max-w" style={{ fontSize: '0.85rem' }}>
                                            <div className="marquee-on-hover"><span>{m.usage_type}</span></div>
                                        </td>
                                        <td className="cell-max-w-large" style={{ fontSize: '0.8rem', color: '#666' }}>
                                            <div className="marquee-on-hover" title={m.usage_notes}><span>{m.usage_notes}</span></div>
                                        </td>
                                        <td>
                                            <div style={{ fontWeight: 'bold' }}>¥{m.price}</div>
                                            <div style={{ fontSize: '0.75rem', color: m.stock < 10 ? '#ff4d4f' : '#52c41a' }}>存: {m.stock} {m.unit}</div>
                                        </td>
                                        <td style={{ textAlign: 'right', paddingRight: '15px' }}>
                                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                                                <button onClick={() => handleOpenMaterialModal(m)} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer' }}><Edit size={18} /></button>
                                                <button onClick={() => handleDeleteMaterial(m.id)} style={{ background: 'none', border: 'none', color: '#ff4d4f', cursor: 'pointer' }}><Trash2 size={18} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modals are outside the .animate-in container to avoid local stacking context issues */}
            {/* Modals */}
            <Modal
                isOpen={showSPUModal}
                onClose={() => setShowSPUModal(false)}
                title={editMode ? '修改产品系列资料' : '创建产品系列(SPU)'}
                width="500px"
            >
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666' }}>SPU 名称</label>
                        <input placeholder="输入产品系列名称" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }} value={newSPU.name} onChange={e => setNewSPU({ ...newSPU, name: e.target.value })} />
                    </div>

                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <label style={{ fontSize: '0.9rem', color: '#666' }}>分类选择</label>
                            <button
                                onClick={() => setShowCategoryManager(true)}
                                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                            >
                                管理分类库
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                            {categories.map(cat => (
                                <div
                                    key={cat.id}
                                    onClick={() => setNewSPU({ ...newSPU, category: cat.name })}
                                    style={{
                                        padding: '6px 14px',
                                        borderRadius: '20px',
                                        fontSize: '0.85rem',
                                        cursor: 'pointer',
                                        border: '1px solid',
                                        transition: 'all 0.2s',
                                        background: newSPU.category === cat.name ? 'var(--primary)' : '#f1f5f9',
                                        borderColor: newSPU.category === cat.name ? 'var(--primary)' : '#e2e8f0',
                                        color: newSPU.category === cat.name ? 'white' : '#475569'
                                    }}
                                >
                                    {cat.name}
                                </div>
                            ))}
                        </div>
                    </div>
                    <div style={{ marginBottom: '15px' }}>
                        <label style={{ fontSize: '0.9rem', color: '#666', marginBottom: '10px', display: 'block' }}>产品类型</label>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            {[
                                { id: 'PHYSICAL', label: '传统工艺品', desc: '需物料/人工生产' },
                                { id: 'DIGITAL', label: '数字藏品', desc: '一次研发/无限售卖' }
                            ].map(t => (
                                <div
                                    key={t.id}
                                    onClick={() => setNewSPU({ ...newSPU, product_type: t.id })}
                                    style={{
                                        flex: 1, padding: '10px', borderRadius: '10px', cursor: 'pointer', border: '2px solid',
                                        transition: 'all 0.2s', textAlign: 'center',
                                        background: newSPU.product_type === t.id ? 'rgba(212, 175, 55, 0.05)' : 'white',
                                        borderColor: newSPU.product_type === t.id ? 'var(--primary)' : '#eee'
                                    }}
                                >
                                    <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: newSPU.product_type === t.id ? 'var(--primary)' : '#333' }}>{t.label}</div>
                                    <div style={{ fontSize: '0.7rem', color: '#999' }}>{t.desc}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <label style={{ fontSize: '0.9rem', color: '#666' }}>产品标签</label>
                            <button
                                onClick={() => setShowTagManager(true)}
                                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                            >
                                管理标签库
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                            {productTags.map(tag => {
                                const tagsArray = newSPU.tags.split(',').map(t => t.trim()).filter(Boolean);
                                const isSelected = tagsArray.includes(tag.name);
                                return (
                                    <div
                                        key={tag.id}
                                        onClick={() => {
                                            let currentTags = [...tagsArray];
                                            if (isSelected) {
                                                currentTags = currentTags.filter(t => t !== tag.name);
                                            } else {
                                                currentTags.push(tag.name);
                                            }
                                            setNewSPU({ ...newSPU, tags: currentTags.join(',') });
                                        }}
                                        style={{
                                            padding: '4px 12px',
                                            borderRadius: '20px',
                                            fontSize: '0.8rem',
                                            cursor: 'pointer',
                                            border: '1px solid',
                                            transition: 'all 0.2s',
                                            background: isSelected ? 'rgba(212, 175, 55, 0.1)' : '#f8fafc',
                                            borderColor: isSelected ? 'var(--primary)' : '#e2e8f0',
                                            color: isSelected ? 'var(--primary)' : '#64748b'
                                        }}
                                    >
                                        {tag.name}
                                    </div>
                                );
                            })}
                        </div>
                        <input placeholder="或输入新标签 (以逗号分隔)" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }} value={newSPU.tags} onChange={e => setNewSPU({ ...newSPU, tags: e.target.value })} />
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666' }}>展示图集</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '10px' }}>
                            {newSPU.images.map((img, idx) => (
                                <div key={idx} style={{ position: 'relative', height: '80px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #ddd' }}>
                                    <img src={`http://localhost:3001${img}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                                    <div
                                        onClick={() => handleRemoveImage(idx)}
                                        style={{ position: 'absolute', top: '2px', right: '2px', background: 'rgba(0,0,0,0.5)', color: 'white', borderRadius: '50%', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '10px' }}
                                    >
                                        <X size={12} />
                                    </div>
                                </div>
                            ))}
                            <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80px', border: '2px dashed #ddd', borderRadius: '8px', cursor: 'pointer', color: '#888', fontSize: '0.7rem' }}>
                                <Plus size={20} />
                                <span>上传图片</span>
                                <input type="file" multiple accept="image/*" hidden onChange={handleImageUpload} />
                            </label>
                        </div>
                    </div>

                    <button className="btn-primary" onClick={handleSaveSPU}>{editMode ? '保存修改' : '确认创建'}</button>
                </div>
            </Modal>

            <Modal
                isOpen={showSKUModal}
                onClose={() => setShowSKUModal(false)}
                title={editMode ? '修改' : '添加' + '规格型号'}
                width="550px"
            >
                <div style={{ display: 'grid', gap: '18px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>型号名称</label>
                        <input style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newSKU.sku_name} onChange={e => setNewSKU({ ...newSKU, sku_name: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div><label>基准销售价</label>
                            <input type="number" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newSKU.price} onChange={e => setNewSKU({ ...newSKU, price: parseFloat(e.target.value) })} />
                        </div>
                        <div><label>销售单位</label>
                            <input style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newSKU.unit} onChange={e => setNewSKU({ ...newSKU, unit: e.target.value })} />
                        </div>
                    </div>

                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <label style={{ fontSize: '0.85rem', color: '#666' }}>相关标签</label>
                            <button
                                onClick={() => setShowTagManager(true)}
                                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.75rem', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                            >
                                管理标签库
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                            {productTags.map(tag => {
                                const tagsArray = newSKU.tags.split(',').map(t => t.trim()).filter(Boolean);
                                const isSelected = tagsArray.includes(tag.name);
                                return (
                                    <div
                                        key={tag.id}
                                        onClick={() => {
                                            let currentTags = [...tagsArray];
                                            if (isSelected) {
                                                currentTags = currentTags.filter(t => t !== tag.name);
                                            } else {
                                                currentTags.push(tag.name);
                                            }
                                            setNewSKU({ ...newSKU, tags: currentTags.join(',') });
                                        }}
                                        style={{
                                            padding: '3px 10px',
                                            borderRadius: '4px',
                                            fontSize: '0.75rem',
                                            cursor: 'pointer',
                                            border: '1px solid',
                                            transition: 'all 0.2s',
                                            background: isSelected ? 'rgba(212, 175, 55, 0.1)' : '#f8fafc',
                                            borderColor: isSelected ? 'var(--primary)' : '#e2e8f0',
                                            color: isSelected ? 'var(--primary)' : '#64748b'
                                        }}
                                    >
                                        {tag.name}
                                    </div>
                                );
                            })}
                        </div>
                        <input placeholder="或输入新标签 (以逗号分隔)" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '0.85rem' }} value={newSKU.tags} onChange={e => setNewSKU({ ...newSKU, tags: e.target.value })} />
                    </div>

                    <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                            <h4 style={{ fontSize: '0.95rem' }}>人力与岗位配额</h4>
                            <button onClick={handleAddLaborRow} style={{ color: 'var(--primary)', cursor: 'pointer', background: 'none', border: 'none', fontWeight: 'bold' }}>+ 增加需求</button>
                        </div>

                        {newSKU.labor.map((l, index) => (
                            <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr', gap: '10px', marginBottom: '10px' }}>
                                <select style={{ padding: '8px', borderRadius: '8px', border: '1px solid #ddd' }} value={l.role_level} onChange={e => handleLaborChange(index, 'role_level', e.target.value)}>
                                    <option>石初匠</option><option>巧石工</option><option>石艺师</option>
                                </select>
                                <div style={{ position: 'relative' }}>
                                    <input type="number" step="0.5" style={{ width: '100%', padding: '8px 45px 8px 10px', borderRadius: '8px', border: '1px solid #ddd' }} value={l.hours} onChange={e => handleLaborChange(index, 'hours', parseFloat(e.target.value))} />
                                    <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: '#999' }}>小时</span>
                                </div>
                                <button onClick={() => handleRemoveLaborRow(index)} style={{ color: '#ff4d4f', background: 'none', border: 'none', cursor: 'pointer' }}><Trash2 size={16} /></button>
                            </div>
                        ))}
                    </div>

                    <div style={{ background: '#fdfaea', padding: '18px', borderRadius: '12px', border: '1px solid #f5e6a8' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                            <h4 style={{ fontSize: '0.95rem', color: '#856404' }}>物料消耗需求 (BOM)</h4>
                            <button onClick={handleAddMaterialRow} style={{ color: '#856404', cursor: 'pointer', background: 'none', border: 'none', fontWeight: 'bold' }}>+ 添加物料</button>
                        </div>

                        {newSKU.selectedMaterials.map((sm, index) => (
                            <div key={index} style={{ display: 'grid', gridTemplateColumns: '3fr 2fr 1fr', gap: '10px', marginBottom: '10px' }}>
                                <select style={{ padding: '8px', borderRadius: '8px', border: '1px solid #ddd' }} value={sm.material_id} onChange={e => handleMaterialChange(index, 'material_id', parseInt(e.target.value))}>
                                    {materials.map(m => (
                                        <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                                    ))}
                                </select>
                                <div style={{ position: 'relative' }}>
                                    <input type="number" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #ddd' }} value={sm.quantity} onChange={e => handleMaterialChange(index, 'quantity', parseFloat(e.target.value))} />
                                </div>
                                <button onClick={() => handleRemoveMaterialRow(index)} style={{ color: '#ff4d4f', background: 'none', border: 'none', cursor: 'pointer' }}><Trash2 size={16} /></button>
                            </div>
                        ))}
                    </div>
                    <button className="btn-primary" onClick={handleSaveSKU}>保存规格资料</button>
                </div>
            </Modal>

            <Modal
                isOpen={showMaterialModal}
                onClose={() => setShowMaterialModal(false)}
                title={editMode ? '修改物料资料' : '新增物料'}
                width="500px"
            >
                <div style={{ display: 'grid', gap: '15px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '10px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <label style={{ fontSize: '0.75rem', color: '#888' }}>物料编码</label>
                            <input placeholder="物料编码" disabled={editMode} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd', background: editMode ? '#f5f5f5' : 'white' }} value={newMaterial.code} onChange={e => setNewMaterial({ ...newMaterial, code: e.target.value })} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <label style={{ fontSize: '0.75rem', color: '#888' }}>物料名称</label>
                            <input placeholder="物料名称" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newMaterial.name} onChange={e => setNewMaterial({ ...newMaterial, name: e.target.value })} />
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <label style={{ fontSize: '0.75rem', color: '#888' }}>物料类型</label>
                            <select style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newMaterial.type} onChange={e => setNewMaterial({ ...newMaterial, type: e.target.value })}>
                                <option value="Raw">原材料</option><option value="Auxiliary">辅助材料</option>
                            </select>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <label style={{ fontSize: '0.75rem', color: '#888' }}>单位</label>
                            <input placeholder="单位 (如:张/瓶/kg)" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newMaterial.unit} onChange={e => setNewMaterial({ ...newMaterial, unit: e.target.value })} />
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '0.75rem', color: '#888' }}>详细规格</label>
                        <input placeholder="详细规格" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newMaterial.spec} onChange={e => setNewMaterial({ ...newMaterial, spec: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <label style={{ fontSize: '0.75rem', color: '#888' }}>预估单价 (￥)</label>
                            <input placeholder="价格" type="number" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newMaterial.price} onChange={e => setNewMaterial({ ...newMaterial, price: parseFloat(e.target.value) })} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <label style={{ fontSize: '0.75rem', color: '#888' }}>当前库存量</label>
                            <input placeholder="库存" type="number" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newMaterial.stock} onChange={e => setNewMaterial({ ...newMaterial, stock: parseFloat(e.target.value) })} />
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '0.75rem', color: '#888' }}>用途分类</label>
                        <input placeholder="用途分类 (如:手工技艺类)" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={newMaterial.usage_type} onChange={e => setNewMaterial({ ...newMaterial, usage_type: e.target.value })} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '0.75rem', color: '#888' }}>备注说明</label>
                        <textarea placeholder="备注 (BOM参考说明)" style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd', minHeight: '80px', fontFamily: 'inherit' }} value={newMaterial.usage_notes} onChange={e => setNewMaterial({ ...newMaterial, usage_notes: e.target.value })} />
                    </div>
                    <button className="btn-primary" onClick={handleSaveMaterial}>{editMode ? '保存修改' : '确认添加'}</button>
                </div>
            </Modal>

            {/* Product Category Manager Modal */}
            <Modal
                isOpen={showCategoryManager}
                onClose={() => setShowCategoryManager(false)}
                title="分类库管理"
                width="450px"
            >
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                    <input
                        placeholder="输入新分类..."
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                        value={newCategoryName}
                        onChange={e => setNewCategoryName(e.target.value)}
                    />
                    <button className="btn-primary" onClick={handleAddCategory}>添加</button>
                </div>

                <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'grid', gap: '10px' }}>
                    {categories.map(cat => (
                        <div key={cat.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
                            <span style={{ fontWeight: '500' }}>{cat.name}</span>
                            <button
                                onClick={() => handleDeleteCategory(cat.id)}
                                style={{ background: 'none', border: 'none', color: '#ff4d4f', cursor: 'pointer' }}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            </Modal>

            {/* Product Tag Manager Modal */}
            <Modal
                isOpen={showTagManager}
                onClose={() => setShowTagManager(false)}
                title="标签库管理"
                width="450px"
            >
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                    <input
                        placeholder="输入新标签..."
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                        value={newTagName}
                        onChange={e => setNewTagName(e.target.value)}
                    />
                    <button className="btn-primary" onClick={handleAddTag}>添加</button>
                </div>

                <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'grid', gap: '8px' }}>
                    {productTags.map(tag => (
                        <div key={tag.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: '#f8fafc', borderRadius: '8px' }}>
                            <span style={{ fontSize: '0.9rem' }}>{tag.name}</span>
                            <button
                                onClick={() => handleDeleteTag(tag.id)}
                                style={{ background: 'none', border: 'none', color: '#ff4d4f', cursor: 'pointer' }}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            </Modal>
        </>
    );
};

export default ProductsPage;
