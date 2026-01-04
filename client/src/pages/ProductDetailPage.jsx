import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Box, Tag, Layers, Package, Database, Info, Image as ImageIcon, Edit, Power, Trash2, X, Plus } from 'lucide-react';
import axios from 'axios';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const ProductDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showEditModal, setShowEditModal] = useState(false);
    const [categories, setCategories] = useState([]);
    const [productTags, setProductTags] = useState([]);
    const [showCategoryManager, setShowCategoryManager] = useState(false);
    const [showTagManager, setShowTagManager] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [newTagName, setNewTagName] = useState('');

    const [editForm, setEditForm] = useState({
        name: '',
        category: '',
        tags: '',
        status: 'Active',
        product_type: 'PHYSICAL',
        images: []
    });

    // SKU Management State
    const [materials, setMaterials] = useState([]);
    const [showSKUModal, setShowSKUModal] = useState(false);
    const [editSKUMode, setEditSKUMode] = useState(false);
    const [currentSKUId, setCurrentSKUId] = useState(null);
    const [newSKU, setNewSKU] = useState({
        spu_id: id, sku_name: '', cost: 0, price: 0, unit: '件',
        labor: [{ role_level: '石初匠', hours: 1, hourly_rate: 20 }],
        selectedMaterials: [],
        tags: ''
    });


    const fetchProduct = async () => {
        try {
            const res = await axios.get(`${API_BASE}/products/${id}`);
            setProduct(res.data);
            setEditForm({
                name: res.data.name,
                category: res.data.category,
                tags: res.data.tags || '',
                status: res.data.status || 'Active',
                product_type: res.data.product_type || 'PHYSICAL',
                images: res.data.images || []
            });
            setLoading(false);
        } catch (err) {
            console.error('Error fetching product', err);
            setLoading(false);
        }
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
            setEditForm({ ...editForm, images: [...editForm.images, ...res.data.urls] });
        } catch (err) {
            alert('图片上传失败');
        }
    };

    const handleRemoveImage = (index) => {
        const updated = [...editForm.images];
        updated.splice(index, 1);
        setEditForm({ ...editForm, images: updated });
    };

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

    const fetchMaterials = async () => {
        try {
            const res = await axios.get(`${API_BASE}/materials`);
            setMaterials(res.data);
        } catch (err) {
            console.error('Error fetching materials', err);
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

    // SKU Handlers
    const handleOpenSKUModal = (sku = null) => {
        if (sku) {
            setEditSKUMode(true);
            setCurrentSKUId(sku.id);
            setNewSKU({
                spu_id: sku.spu_id,
                sku_name: sku.sku_name,
                cost: sku.cost,
                price: sku.price,
                unit: sku.unit,
                tags: sku.tags || '',
                labor: sku.labor && sku.labor.length > 0 ? sku.labor : [{ role_level: '石初匠', hours: 1, hourly_rate: 20 }],
                selectedMaterials: sku.materials?.map(m => ({ material_id: m.material_id || m.id, quantity: m.quantity, name: m.name, unit: m.unit })) || []
            });
        } else {
            setEditSKUMode(false);
            setNewSKU({
                spu_id: id,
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

    const handleSaveSKU = async () => {
        try {
            const payload = {
                ...newSKU,
                materials: newSKU.selectedMaterials.map(m => ({ material_id: m.material_id || m.id, quantity: m.quantity }))
            };
            if (editSKUMode) {
                await axios.patch(`${API_BASE}/products/sku/${currentSKUId}`, payload);
            } else {
                await axios.post(`${API_BASE}/products/sku`, payload);
            }
            setShowSKUModal(false);
            fetchProduct();
        } catch (err) {
            alert('保存 SKU 失败');
        }
    };

    const handleDeleteSKU = async (skuId) => {
        if (!window.confirm('确定删除该规格型号吗？')) return;
        try {
            await axios.delete(`${API_BASE}/products/sku/${skuId}`);
            fetchProduct();
        } catch (err) {
            alert('删除失败');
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

    useEffect(() => {
        fetchProduct();
        fetchCategories();
        fetchProductTags();
        fetchMaterials();
    }, [id]);

    const handleUpdateProduct = async () => {
        try {
            await axios.patch(`${API_BASE}/products/spu/${id}`, editForm);
            setShowEditModal(false);
            fetchProduct();
        } catch (err) {
            alert('更新产品失败');
        }
    };

    const handleToggleStatus = async () => {
        const nextStatus = product.status === 'Active' ? 'Inactive' : 'Active';
        try {
            await axios.patch(`${API_BASE}/products/spu/${id}`, { ...editForm, status: nextStatus });
            fetchProduct();
        } catch (err) {
            alert('切换状态失败');
        }
    };

    const handleDeleteProduct = async () => {
        if (!window.confirm('确定要删除整个产品系列吗？这将同时影响所有关联款式。')) return;
        try {
            // Logic for deleting SPU might need a specific endpoint, assuming it exists based on list view
            await axios.delete(`${API_BASE}/products/spu/${id}`);
            navigate('/products');
        } catch (err) {
            alert('删除失败，可能该产品已有订单关联');
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>加载中...</div>;
    if (!product) return <div style={{ padding: '40px', textAlign: 'center' }}>产品不存在</div>;

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <button
                    onClick={() => navigate(-1)}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.9rem' }}
                >
                    <ChevronLeft size={18} /> 返回产品库
                </button>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn-secondary" onClick={handleToggleStatus} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: product.status === 'Active' ? '#faad14' : '#52c41a' }}>
                        <Power size={16} /> {product.status === 'Active' ? '下架' : '上架'}
                    </button>
                    <button className="btn-secondary" onClick={() => setShowEditModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                        <Edit size={16} /> 基础资料修改
                    </button>
                    <button className="btn-secondary" onClick={handleDeleteProduct} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: '#ff4d4f', borderColor: '#ff4d4f' }}>
                        <Trash2 size={16} /> 删除
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '30px', marginBottom: '40px' }}>
                <div style={{ width: '300px', height: '300px', background: 'white', borderRadius: '20px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                    {product.images?.[0] ? (
                        <img src={`http://localhost:3001${product.images[0]}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={product.name} />
                    ) : (
                        <ImageIcon size={60} color="#cbd5e1" />
                    )}
                </div>
                <div style={{ flex: 1, paddingTop: '10px' }}>
                    <div style={{ marginBottom: '20px' }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <span style={{ padding: '4px 12px', background: 'rgba(212, 175, 55, 0.1)', color: 'var(--primary)', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'bold' }}>{product.category}</span>
                            {product.product_type === 'DIGITAL' && (
                                <span style={{ padding: '4px 12px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'bold' }}>数字文创</span>
                            )}
                        </div>
                        <h1 style={{ fontSize: '2.2rem', marginTop: '10px', marginBottom: '10px' }}>{product.name}</h1>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {product.tags && product.tags.split(',').map(tag => (
                                <span key={tag} style={{ fontSize: '0.75rem', color: '#64748b', background: '#f1f5f9', padding: '2px 10px', borderRadius: '20px' }}>#{tag}</span>
                            ))}
                        </div>
                    </div>

                    <div className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.5)' }}>
                        <div style={{ display: 'flex', gap: '40px' }}>
                            <div>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>SKU款式数量</p>
                                <p style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{product.skus?.length || 0} 款</p>
                            </div>
                            <div>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>上架状态</p>
                                <p style={{ fontSize: '1.2rem', fontWeight: 'bold', color: product.status === 'Active' ? '#10b981' : '#94a3b8' }}>
                                    {product.status === 'Active' ? '销售中 (Active)' : '已停售 (Inactive)'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Layers size={22} color="var(--primary)" />
                    <h2 style={{ fontSize: '1.4rem' }}>款式详情 (SKU List)</h2>
                </div>
                <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem' }} onClick={() => handleOpenSKUModal()}>
                    + 添加新款式
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '20px' }}>
                {product.skus?.map(sku => (
                    <div key={sku.id} className="glass-card" style={{ position: 'relative' }}>
                        <div style={{ position: 'absolute', top: '15px', right: '15px', display: 'flex', gap: '8px' }}>
                            <button onClick={() => handleOpenSKUModal(sku)} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                                <Edit size={14} />
                            </button>
                            <button onClick={() => handleDeleteSKU(sku.id)} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#ff4d4f', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                                <Trash2 size={14} />
                            </button>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                            <div style={{ paddingRight: '100px' }}>
                                <h3 style={{ fontSize: '1.2rem', margin: 0 }}>{sku.sku_name}</h3>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                                    {(sku.tags || '').split(',').filter(t => t).map((tag, i) => (
                                        <span key={i} style={{ fontSize: '11px', background: '#f1f5f9', padding: '2px 10px', borderRadius: '4px', color: '#64748b' }}>{tag}</span>
                                    ))}
                                </div>
                            </div>
                            <div style={{ textAlign: 'right', marginTop: '35px' }}>
                                <div style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--primary)' }}>¥{sku.price}</div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>成本 ¥{sku.cost}</div>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: '#475569', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                    <Database size={14} /> 人工需求
                                </div>
                                {sku.labor?.map((l, i) => (
                                    <div key={i} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                        <span>{l.role_level}</span>
                                        <span style={{ color: '#1e40af' }}>{l.hours}h</span>
                                    </div>
                                ))}
                            </div>
                            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: '#475569', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                    <Package size={14} /> 物料构成
                                </div>
                                {sku.materials?.map((m, i) => (
                                    <div key={i} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                        <span className="text-truncate" style={{ maxWidth: '100px' }}>{m.name}</span>
                                        <span style={{ color: '#1e40af' }}>{m.quantity}{m.unit}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <Modal
                isOpen={showEditModal}
                onClose={() => setShowEditModal(false)}
                title="修改产品系列资料"
                width="500px"
            >
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b' }}>SPU 名称</label>
                        <input placeholder="输入产品系列名称" style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }} value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                    </div>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <label style={{ fontSize: '0.9rem', color: '#64748b' }}>分类选择</label>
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
                                    onClick={() => setEditForm({ ...editForm, category: cat.name })}
                                    style={{
                                        padding: '5px 12px',
                                        borderRadius: '20px',
                                        fontSize: '0.8rem',
                                        cursor: 'pointer',
                                        border: '1px solid',
                                        transition: 'all 0.2s',
                                        background: editForm.category === cat.name ? 'var(--primary)' : '#f1f5f9',
                                        borderColor: editForm.category === cat.name ? 'var(--primary)' : '#e2e8f0',
                                        color: editForm.category === cat.name ? 'white' : '#475569'
                                    }}
                                >
                                    {cat.name}
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '10px', display: 'block' }}>产品类型</label>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            {[
                                { id: 'PHYSICAL', label: '传统工艺品', desc: '需物料/人工生产' },
                                { id: 'DIGITAL', label: '数字藏品', desc: '一次研发/无限售卖' }
                            ].map(t => (
                                <div
                                    key={t.id}
                                    onClick={() => setEditForm({ ...editForm, product_type: t.id })}
                                    style={{
                                        flex: 1, padding: '10px', borderRadius: '10px', cursor: 'pointer', border: '2px solid',
                                        transition: 'all 0.2s', textAlign: 'center',
                                        background: editForm.product_type === t.id ? 'rgba(212, 175, 55, 0.05)' : 'white',
                                        borderColor: editForm.product_type === t.id ? 'var(--primary)' : '#eee'
                                    }}
                                >
                                    <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: editForm.product_type === t.id ? 'var(--primary)' : '#333' }}>{t.label}</div>
                                    <div style={{ fontSize: '0.7rem', color: '#999' }}>{t.desc}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <label style={{ fontSize: '0.9rem', color: '#64748b' }}>产品标签</label>
                            <button
                                onClick={() => setShowTagManager(true)}
                                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                            >
                                管理标签库
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                            {productTags.map(tag => {
                                const tagsArray = editForm.tags.split(',').map(t => t.trim()).filter(Boolean);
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
                                            setEditForm({ ...editForm, tags: currentTags.join(',') });
                                        }}
                                        style={{
                                            padding: '4px 12px',
                                            borderRadius: '20px',
                                            fontSize: '0.8rem',
                                            cursor: 'pointer',
                                            border: '1px solid',
                                            transition: 'all 0.2s',
                                            background: isSelected ? 'rgba(212, 175, 55, 0.1)' : '#f1f5f9',
                                            borderColor: isSelected ? 'var(--primary)' : '#e2e8f0',
                                            color: isSelected ? 'var(--primary)' : '#475569'
                                        }}
                                    >
                                        {tag.name}
                                    </div>
                                );
                            })}
                        </div>
                        <input placeholder="或输入新标签 (以逗号分隔)" style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }} value={editForm.tags} onChange={e => setEditForm({ ...editForm, tags: e.target.value })} />
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#64748b' }}>展示图集</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '10px' }}>
                            {editForm.images.map((img, idx) => (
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

                    <button className="btn-primary" onClick={handleUpdateProduct} style={{ marginTop: '10px', padding: '14px' }}>保存修改</button>
                </div>
            </Modal>
            {/* Category Manager Modal */}
            <Modal
                isOpen={showCategoryManager}
                onClose={() => setShowCategoryManager(false)}
                title="分类库管理"
                width="400px"
            >
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                    <input
                        placeholder="新分类..."
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                        value={newCategoryName}
                        onChange={e => setNewCategoryName(e.target.value)}
                    />
                    <button className="btn-primary" onClick={handleAddCategory}>添加</button>
                </div>

                <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'grid', gap: '8px' }}>
                    {categories.map(cat => (
                        <div key={cat.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: '#f8fafc', borderRadius: '8px' }}>
                            <span style={{ fontSize: '0.9rem' }}>{cat.name}</span>
                            <button
                                onClick={() => handleDeleteCategory(cat.id)}
                                style={{ background: 'none', border: 'none', color: '#ff4d4f', cursor: 'pointer' }}
                            >
                                <Trash2 size={14} />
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
                width="400px"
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

            {/* SKU Modal */}
            <Modal
                isOpen={showSKUModal}
                onClose={() => setShowSKUModal(false)}
                title={editSKUMode ? '修改规格型号' : '添加规格型号'}
                width="550px"
            >
                <div style={{ display: 'grid', gap: '18px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px', color: '#64748b' }}>型号名称</label>
                        <input style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} value={newSKU.sku_name} onChange={e => setNewSKU({ ...newSKU, sku_name: e.target.value })} placeholder="例如：精装版、标准款" />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px', color: '#64748b' }}>基准销售价</label>
                            <input type="number" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} value={newSKU.price} onChange={e => setNewSKU({ ...newSKU, price: parseFloat(e.target.value) })} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px', color: '#64748b' }}>销售单位</label>
                            <input style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} value={newSKU.unit} onChange={e => setNewSKU({ ...newSKU, unit: e.target.value })} />
                        </div>
                    </div>

                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <label style={{ fontSize: '0.85rem', color: '#64748b' }}>相关标签</label>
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
                        <input placeholder="或输入新标签 (以逗号分隔)" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.85rem' }} value={newSKU.tags} onChange={e => setNewSKU({ ...newSKU, tags: e.target.value })} />
                    </div>

                    <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                            <h4 style={{ fontSize: '0.95rem', margin: 0 }}>人力与岗位配额</h4>
                            <button onClick={handleAddLaborRow} style={{ color: 'var(--primary)', cursor: 'pointer', background: 'none', border: 'none', fontWeight: 'bold' }}>+ 增加需求</button>
                        </div>

                        {newSKU.labor.map((l, index) => (
                            <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr', gap: '10px', marginBottom: '10px' }}>
                                <select style={{ padding: '8px', borderRadius: '8px', border: '1px solid #e2e8f0' }} value={l.role_level} onChange={e => handleLaborChange(index, 'role_level', e.target.value)}>
                                    <option>石初匠</option>
                                    <option>巧石工</option>
                                    <option>石艺师</option>
                                </select>
                                <div style={{ position: 'relative' }}>
                                    <input type="number" step="0.5" style={{ width: '100%', padding: '8px 45px 8px 10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} value={l.hours} onChange={e => handleLaborChange(index, 'hours', parseFloat(e.target.value))} />
                                    <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: '#94a3b8' }}>小时</span>
                                </div>
                                <button onClick={() => handleRemoveLaborRow(index)} style={{ color: '#ff4d4f', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={16} /></button>
                            </div>
                        ))}
                    </div>

                    <div style={{ background: '#fdfaea', padding: '18px', borderRadius: '12px', border: '1px solid #f5e6a8' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                            <h4 style={{ fontSize: '0.95rem', margin: 0 }}>所需物料库 (BOM)</h4>
                            <button onClick={handleAddMaterialRow} style={{ color: '#854d0e', cursor: 'pointer', background: 'none', border: 'none', fontWeight: 'bold' }}>+ 引用库存</button>
                        </div>

                        {newSKU.selectedMaterials.map((m, index) => (
                            <div key={index} style={{ display: 'grid', gridTemplateColumns: '3fr 2fr 1fr', gap: '10px', marginBottom: '10px' }}>
                                <select style={{ padding: '8px', borderRadius: '8px', border: '1px solid #e2e8f0' }} value={m.material_id || m.id} onChange={e => handleMaterialChange(index, 'material_id', parseInt(e.target.value))}>
                                    {materials.map(mat => (
                                        <option key={mat.id} value={mat.id}>{mat.name} ({mat.unit})</option>
                                    ))}
                                </select>
                                <input type="number" placeholder="消耗量" style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #e2e8f0' }} value={m.quantity} onChange={e => handleMaterialChange(index, 'quantity', parseFloat(e.target.value))} />
                                <button onClick={() => handleRemoveMaterialRow(index)} style={{ color: '#ff4d4f', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={16} /></button>
                            </div>
                        ))}
                        {newSKU.selectedMaterials.length === 0 && <div style={{ textAlign: 'center', color: '#854d0e', fontSize: '0.8rem', opacity: 0.6 }}>暂未引用物料</div>}
                    </div>

                    <button className="btn-primary" onClick={handleSaveSKU} style={{ padding: '14px' }}>{editSKUMode ? '保存 SKU 修改' : '确认添加款式'}</button>
                </div>
            </Modal>
        </div>
    );
};

export default ProductDetailPage;
