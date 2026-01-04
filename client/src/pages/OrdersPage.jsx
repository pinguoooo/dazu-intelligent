import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Cpu, UserCheck, Plus, X, Package, Calendar, Tag, FileText, Loader2, AlertTriangle, Check } from 'lucide-react';
import axios from 'axios';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const OrdersPage = ({ user }) => {
    const [orders, setOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [artisans, setArtisans] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    // Filter/Search/Sort State
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('全部');
    const [sortConfig, setSortConfig] = useState({ key: 'order_date', direction: 'desc' });

    const [newOrder, setNewOrder] = useState({
        sku_id: '',
        quantity: 1,
        platform: 'Tmall',
        price: '',
        priority: '普通',
        notes: '',
        artisan_id: '',
        allocate_type: 'manual'
    });
    const [aiHighlight, setAiHighlight] = useState(false);
    const [isPredicting, setIsPredicting] = useState(false);

    // Bulk Import State
    const [importOrders, setImportOrders] = useState([]);
    const [showImportPreview, setShowImportPreview] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const fileInputRef = React.useRef(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [ordersRes, prodsRes, artisansRes] = await Promise.all([
                axios.get(`${API_BASE}/orders`),
                axios.get(`${API_BASE}/products`),
                axios.get(`${API_BASE}/artisans`)
            ]);

            let filteredOrders = ordersRes.data;
            if (user?.artisan_id) {
                filteredOrders = filteredOrders.filter(o => o.artisan_id === user.artisan_id);
            }

            setOrders(filteredOrders);
            setProducts(prodsRes.data);
            setArtisans(artisansRes.data);
            setLoading(false);
        } catch (err) {
            console.error('Error fetching data', err);
            setLoading(false);
        }
    };

    const handleCreateOrder = async () => {
        if (!newOrder.sku_id) return alert('请选择产品型号 (SKU)');
        try {
            const payload = { ...newOrder };
            await axios.post(`${API_BASE}/orders`, payload);
            setShowModal(false);
            setNewOrder({ sku_id: '', quantity: 1, platform: 'Tmall', price: '', priority: '普通', notes: '', artisan_id: '', allocate_type: 'manual' });
            fetchData();
        } catch (err) {
            alert('创建订单失败');
        }
    };

    const handleAutoPredict = async () => {
        if (!newOrder.price || !newOrder.sku_id) {
            return alert('请先选择产品并确认单价，以便 AI 计算最优分配');
        }
        setIsPredicting(true);
        try {
            const res = await axios.get(`${API_BASE}/orders/predict-allocation`, {
                params: {
                    price: newOrder.price * newOrder.quantity,
                    priority: newOrder.priority
                }
            });

            setTimeout(() => {
                setIsPredicting(false);
                if (res.data.id) {
                    setNewOrder(prev => ({ ...prev, artisan_id: String(res.data.id) }));
                    setAiHighlight(true);
                    setTimeout(() => setAiHighlight(false), 3000);
                } else {
                    alert(res.data.message || '通过 AI 未能找到合适的空闲工匠，建议手动分配');
                }
            }, 500);
        } catch (err) {
            setIsPredicting(false);
            console.error('Prediction failed', err);
            alert('AI 调度系统响应异常');
        }
    };



    // Auto-trigger AI prediction when product is selected in 'auto' mode
    useEffect(() => {
        if (showModal && newOrder.allocate_type === 'auto' && newOrder.sku_id && newOrder.price) {
            handleAutoPredict();
        }
    }, [newOrder.sku_id]);

    const handleDeleteOrder = async (id) => {
        if (!window.confirm('确定删除该订单吗？')) return;
        try {
            await axios.delete(`${API_BASE}/orders/${id}`);
            fetchData();
        } catch (err) {
            alert('删除失败');
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target.result;
            const rows = text.split('\n').filter(row => row.trim());
            const headers = rows[0].split(',').map(h => h.trim());

            const data = rows.slice(1).map((row, index) => {
                const values = row.split(',').map(v => v.trim());
                const obj = {};
                headers.forEach((h, i) => obj[h.toLowerCase()] = values[i]);

                // Match with existing SKUs
                const matchedSku = allSkus.find(s =>
                    s.spu_name?.toLowerCase() === obj.spu?.toLowerCase() &&
                    s.sku_name?.toLowerCase() === obj.sku?.toLowerCase()
                );

                return {
                    id: index,
                    spu_name: obj.spu,
                    sku_name: obj.sku,
                    quantity: parseInt(obj.quantity) || 1,
                    price: obj.price || (matchedSku ? matchedSku.price : 0),
                    platform: obj.platform || 'Tmall',
                    priority: obj.priority || '普通',
                    notes: obj.notes || '',
                    sku_id: matchedSku ? matchedSku.id : null,
                    selected: !!matchedSku,
                    suggested_artisan: null,
                    status: matchedSku ? 'ready' : 'missing_sku'
                };
            });

            // Intelligent assignment for ready orders
            const sortedArtisans = [...artisans].sort((a, b) => (a.current_load / a.max_load) - (b.current_load / b.max_load));
            data.forEach((order, idx) => {
                if (order.status === 'ready') {
                    order.suggested_artisan = sortedArtisans[idx % sortedArtisans.length].id;
                }
            });

            setImportOrders(data);
            setShowImportPreview(true);
            e.target.value = null; // Reset input
        };
        reader.readAsText(file);
    };

    const handleBulkSubmit = async () => {
        const toImport = importOrders.filter(o => o.selected && o.sku_id);
        if (toImport.length === 0) return alert('请选择至少一个有效的订单进行导入');

        setIsImporting(true);
        try {
            // Batch create orders
            await Promise.all(toImport.map(o =>
                axios.post(`${API_BASE}/orders`, {
                    sku_id: o.sku_id,
                    quantity: o.quantity,
                    platform: o.platform,
                    price: o.price,
                    priority: o.priority,
                    notes: o.notes,
                    artisan_id: o.suggested_artisan
                })
            ));

            setShowImportPreview(false);
            fetchData();
            alert(`成功导入 ${toImport.length} 条订单！`);
        } catch (err) {
            alert('批量结算失败: ' + err.message);
        } finally {
            setIsImporting(false);
        }
    };

    // --- LOGIC ---
    const allSkus = useMemo(() => {
        return Array.isArray(products)
            ? products.flatMap(spu => (spu.skus || []).map(sku => ({
                ...sku,
                spu_name: spu.name,
                display_name: `${spu.name} - ${sku.sku_name}`
            })))
            : [];
    }, [products]);

    const filteredAndSortedOrders = useMemo(() => {
        let result = [...orders];

        if (searchQuery) {
            const lowQuery = searchQuery.toLowerCase();
            result = result.filter(o =>
                String(o.id).includes(lowQuery) ||
                o.spu_name?.toLowerCase().includes(lowQuery) ||
                o.sku_name?.toLowerCase().includes(lowQuery) ||
                o.artisan_name?.toLowerCase().includes(lowQuery)
            );
        }

        if (statusFilter !== '全部') {
            result = result.filter(o => o.status === statusFilter);
        }

        result.sort((a, b) => {
            let valA = a[sortConfig.key];
            let valB = b[sortConfig.key];

            if (sortConfig.key === 'priority') {
                const weights = { '紧急': 2, '普通': 1 };
                valA = weights[a.priority] || 0;
                valB = weights[b.priority] || 0;
            } else if (sortConfig.key === 'product') {
                valA = (a.spu_name + a.sku_name).toLowerCase();
                valB = (b.spu_name + b.sku_name).toLowerCase();
            }

            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });

        return result;
    }, [orders, searchQuery, statusFilter, sortConfig]);

    const requestSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const SortIndicator = ({ columnKey }) => {
        if (sortConfig.key !== columnKey) return <span style={{ opacity: 0.2, marginLeft: '4px' }}>⇅</span>;
        return <span style={{ marginLeft: '4px', color: 'var(--primary)' }}>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>;
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>数据加载中...</div>;

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem' }}>{user.artisan_id ? '我的任务记录' : '订单调度中心'}</h1>
                    <p style={{ color: 'var(--text-muted)' }}>{user.artisan_id ? '查看您已承接的历史订单与当前状态' : '管理 SPU/SKU 级订单流转与工匠负荷分配'}</p>
                </div>
                {!user.artisan_id && (
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button className="btn-primary" onClick={() => {
                            setNewOrder(prev => ({ ...prev, allocate_type: 'manual' }));
                            setShowModal(true);
                        }} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Plus size={18} /> 新增订单
                        </button>
                        <button
                            className="btn-primary"
                            onClick={() => {
                                setNewOrder(prev => ({ ...prev, allocate_type: 'auto' }));
                                setShowModal(true);
                            }}
                            style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
                        >
                            <Cpu size={18} /> AI 智能秒派单
                        </button>
                        <button
                            className="btn-primary"
                            style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#2c3e50' }}
                            onClick={() => fileInputRef.current.click()}
                        >
                            <FileText size={18} /> 批量导入
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            accept=".csv"
                            onChange={handleFileUpload}
                        />
                    </div>
                )}
            </div>

            <div className="glass-card" style={{ marginBottom: '24px', display: 'flex', gap: '20px', alignItems: 'center' }}>
                <div style={{ flex: 1, position: 'relative' }}>
                    <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                    <input
                        type="text"
                        placeholder="通过订单ID、SPU或SKU搜索..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ width: '100%', padding: '12px 12px 12px 40px', borderRadius: '8px', border: '1px solid #ddd', outline: 'none' }}
                    />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Filter size={16} color="#999" />
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        style={{ border: '1px solid #ddd', padding: '8px 12px', borderRadius: '8px', background: 'white' }}
                    >
                        <option value="全部">全部状态</option>
                        <option value="Pending">待分配</option>
                        <option value="Processing">生产中</option>
                        <option value="Completed">已完成</option>
                    </select>
                </div>
            </div>

            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '2px solid var(--bg-color)', background: '#fafafa', textAlign: 'left' }}>
                            <th style={{ padding: '15px', cursor: 'pointer' }} onClick={() => requestSort('id')}>订单编号 <SortIndicator columnKey="id" /></th>
                            <th style={{ cursor: 'pointer' }} onClick={() => requestSort('product')}>关联 SPU / SKU <SortIndicator columnKey="product" /></th>
                            <th>单价/数量</th>
                            <th>总额</th>
                            <th>分配工匠</th>
                            <th style={{ cursor: 'pointer' }} onClick={() => requestSort('priority')}>优先级 <SortIndicator columnKey="priority" /></th>
                            <th style={{ cursor: 'pointer' }} onClick={() => requestSort('order_date')}>下单时间 <SortIndicator columnKey="order_date" /></th>
                            <th style={{ textAlign: 'right', paddingRight: '24px' }}>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredAndSortedOrders.length === 0 ? (
                            <tr><td colSpan="8" style={{ textAlign: 'center', padding: '100px', color: '#bfbfbf' }}>
                                <Package size={48} style={{ opacity: 0.1, marginBottom: '10px' }} /><br />
                                未找到匹配的订单数据
                            </td></tr>
                        ) : filteredAndSortedOrders.map((o) => (
                            <tr
                                key={o.id}
                                style={{ borderBottom: '1px solid var(--bg-color)', cursor: 'pointer', transition: 'background 0.2s' }}
                                className="table-row-hover"
                                onClick={() => navigate(`/orders/${o.id}`)}
                            >
                                <td style={{ padding: '15px', fontWeight: 'bold' }}>#{o.id}</td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{ fontWeight: '600' }}>{o.spu_name}</div>
                                        {o.product_type === 'DIGITAL' && (
                                            <span style={{ fontSize: '0.65rem', background: '#e0e7ff', color: '#4338ca', padding: '1px 6px', borderRadius: '4px' }}>数字</span>
                                        )}
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#999' }}>型号: {o.sku_name}</div>
                                    {o.is_asset_ready && (
                                        <div style={{ fontSize: '0.7rem', color: '#52c41a', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '4px' }}>
                                            <Check size={10} /> 成品已上架 (零边际成本)
                                        </div>
                                    )}
                                </td>
                                <td>¥{o.unit_price} x {o.quantity}</td>
                                <td style={{ fontWeight: 'bold', color: 'var(--primary)' }}>¥{o.total_price?.toLocaleString()}</td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 'bold' }}>
                                            {o.artisan_name ? o.artisan_name.charAt(0) : '?'}
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: '500' }}>{o.artisan_name || '待调度'}</div>
                                            <div style={{ fontSize: '0.75rem', color: o.status === 'Completed' ? '#52c41a' : o.status === 'Processing' ? '#1890ff' : '#faad14' }}>
                                                {o.status === 'Completed' ? '已完成' : o.status === 'Processing' ? '生产中' : '等分配'}
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <span className="tag" style={{ border: 'none', background: o.priority === '紧急' ? '#fff1f0' : '#f5f5f5', color: o.priority === '紧急' ? '#ff4d4f' : '#8c8c8c' }}>
                                        {o.priority}
                                    </span>
                                </td>
                                <td style={{ color: '#8c8c8c', fontSize: '0.85rem' }}>{new Date(o.order_date).toLocaleString()}</td>
                                <td style={{ textAlign: 'right', paddingRight: '24px' }}>
                                    {o.status !== 'Completed' ? (
                                        <button onClick={(e) => { e.stopPropagation(); handleDeleteOrder(o.id); }} style={{ border: 'none', background: 'transparent', color: '#ff4d4f', cursor: 'pointer', fontWeight: '500' }}>取消</button>
                                    ) : (
                                        <span style={{ color: '#bfbfbf', fontSize: '0.85rem' }}>锁定</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}


                title={newOrder.allocate_type === 'auto' ? "AI 智能极速派单" : "创建销售订单"}
                width="500px"
            >
                <div style={{ display: 'grid', gap: '15px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}><Package size={14} /> 选择产品型号 (SKU)</label>
                        <select
                            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                            value={newOrder.sku_id}
                            onChange={e => {
                                const sku = allSkus.find(s => s.id === parseInt(e.target.value));
                                setNewOrder({ ...newOrder, sku_id: e.target.value, price: sku ? sku.price : '' });
                            }}
                        >
                            <option value="">-- 请选择 SKU --</option>
                            {allSkus.map(s => <option key={s.id} value={s.id}>{s.display_name} (原价 ¥{s.price})</option>)}
                        </select>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>单价 (可修改)</label>
                            <input type="number" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd' }}
                                value={newOrder.price} onChange={e => setNewOrder({ ...newOrder, price: e.target.value })} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>数量</label>
                            <input type="number" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd' }}
                                value={newOrder.quantity} onChange={e => setNewOrder({ ...newOrder, quantity: parseInt(e.target.value) })} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>下单平台</label>
                            <select style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd' }}
                                value={newOrder.platform} onChange={e => setNewOrder({ ...newOrder, platform: e.target.value })}>
                                <option>Tmall</option>
                                <option>京东</option>
                                <option>抖音文创</option>
                                <option>线下工坊</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>优先级</label>
                            <select style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd' }}
                                value={newOrder.priority} onChange={e => setNewOrder({ ...newOrder, priority: e.target.value })}>
                                <option>普通</option>
                                <option>紧急</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}><Tag size={14} /> 备注信息</label>
                        <textarea style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd', height: '60px' }}
                            value={newOrder.notes} onChange={e => setNewOrder({ ...newOrder, notes: e.target.value })} placeholder="例如: 客户要求刻字 '吉祥如意'" />
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}><Cpu size={14} /> 调度承接人</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <select
                                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                                className={aiHighlight ? 'ai-highlight' : ''}
                                value={newOrder.artisan_id}
                                onChange={e => setNewOrder({ ...newOrder, artisan_id: e.target.value })}
                            >
                                <option value="">-- 系统自动分配 / 待定 --</option>
                                {artisans.map(a => (
                                    <option key={a.id} value={a.id}>
                                        {a.name} ({a.level} | 负荷 {a.current_load}/{a.max_load})
                                    </option>
                                ))}
                            </select>
                            <button
                                className="btn-secondary"
                                onClick={handleAutoPredict}
                                disabled={isPredicting}
                                style={{ padding: '0 15px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', minWidth: '100px', justifyContent: 'center' }}
                            >
                                {isPredicting ? <Loader2 size={14} className="animate-spin" /> : <Cpu size={14} />}
                                {isPredicting ? '计算中...' : 'AI 推荐'}
                            </button>
                        </div>
                    </div>

                    <div style={{ borderTop: '1px solid #eee', paddingTop: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontSize: '0.75rem', color: '#999' }}>预估总价</div>
                            <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--primary)' }}>¥{(newOrder.price * newOrder.quantity).toLocaleString()}</div>
                        </div>
                        <button className="btn-primary" onClick={handleCreateOrder} style={{ padding: '10px 40px' }}>确认并分配</button>
                    </div>
                </div>
            </Modal>

            {/* Import Preview Modal */}
            <Modal
                isOpen={showImportPreview}
                onClose={() => setShowImportPreview(false)}
                title="批量导入订单核对"
                width="900px"
            >
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div style={{ padding: '12px', background: '#f0f7ff', borderRadius: '8px', border: '1px solid #bae7ff', fontSize: '0.85rem', color: '#0050b3' }}>
                        提示：系统已自动匹配现有库房中的 SKU。未匹配成功（Missing SKU）的订单将无法直接导入，请先在“商品管理”中创建对应型号。
                    </div>

                    <div style={{ maxHeight: '450px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '8px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                            <thead style={{ position: 'sticky', top: 0, background: '#fafafa', borderBottom: '1px solid #eee' }}>
                                <tr style={{ textAlign: 'left' }}>
                                    <th style={{ padding: '12px 15px' }}>
                                        <input
                                            type="checkbox"
                                            onChange={(e) => {
                                                const checked = e.target.checked;
                                                setImportOrders(importOrders.map(o => ({
                                                    ...o,
                                                    selected: o.status === 'ready' ? checked : false
                                                })));
                                            }}
                                            checked={importOrders.length > 0 && importOrders.every(o => o.status !== 'ready' || o.selected)}
                                        />
                                    </th>
                                    <th>商品型号 (SPU/SKU)</th>
                                    <th>单价/数量</th>
                                    <th>智能分配建议</th>
                                    <th>状态</th>
                                </tr>
                            </thead>
                            <tbody>
                                {importOrders.map((o, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid #f5f5f5', background: o.status === 'missing_sku' ? '#fffbe6' : 'transparent' }}>
                                        <td style={{ padding: '12px 15px' }}>
                                            <input
                                                type="checkbox"
                                                disabled={o.status === 'missing_sku'}
                                                checked={o.selected}
                                                onChange={() => {
                                                    setImportOrders(importOrders.map((item, i) =>
                                                        i === idx ? { ...item, selected: !item.selected } : item
                                                    ));
                                                }}
                                            />
                                        </td>
                                        <td>
                                            <div style={{ fontWeight: '600' }}>{o.spu_name}</div>
                                            <div style={{ fontSize: '0.75rem', color: '#999' }}>规格: {o.sku_name}</div>
                                        </td>
                                        <td>¥{o.price} x {o.quantity}</td>
                                        <td>
                                            <select
                                                style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '0.8rem' }}
                                                value={o.suggested_artisan || ''}
                                                onChange={(e) => {
                                                    setImportOrders(importOrders.map((item, i) =>
                                                        i === idx ? { ...item, suggested_artisan: e.target.value } : item
                                                    ));
                                                }}
                                            >
                                                <option value="">-- 手动分配 --</option>
                                                {artisans.map(a => (
                                                    <option key={a.id} value={a.id}>{a.name} (负荷 {a.current_load})</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td>
                                            {o.status === 'ready' ? (
                                                <span style={{ color: '#52c41a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <Check size={14} /> 就绪
                                                </span>
                                            ) : (
                                                <span style={{ color: '#faad14', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <AlertTriangle size={14} /> 缺少SKU
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
                        <button className="btn-secondary" onClick={() => setShowImportPreview(false)} style={{ padding: '10px 20px' }}>取消</button>
                        <button
                            className="btn-primary"
                            disabled={isImporting || importOrders.filter(o => o.selected).length === 0}
                            onClick={handleBulkSubmit}
                            style={{ padding: '10px 30px', background: '#2c3e50' }}
                        >
                            {isImporting ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
                            {isImporting ? '导入中...' : `确认导入 ${importOrders.filter(o => o.selected).length} 条订单`}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default OrdersPage;
