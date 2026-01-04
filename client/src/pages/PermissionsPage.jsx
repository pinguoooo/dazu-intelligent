import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shield, Users, Save, Plus, CheckCircle2, AlertCircle, Target } from 'lucide-react';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api/rbac';

const PermissionsPage = () => {
    const [activeTab, setActiveTab] = useState('roles');
    const [roles, setRoles] = useState([]);
    const [permissions, setPermissions] = useState([]);
    const [users, setUsers] = useState([]);
    const [artisans, setArtisans] = useState([]);
    const [loading, setLoading] = useState(true);

    const [showRoleModal, setShowRoleModal] = useState(false);
    const [showUserModal, setShowUserModal] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [editingUser, setEditingUser] = useState(null);
    const [roleForm, setRoleForm] = useState({ name: '', description: '', permissions: [], workbench_mode: 'ADMIN' });
    const [userForm, setUserForm] = useState({ username: '', password: '', role_id: '', artisan_id: '' });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [rolesRes, permsRes, usersRes, artisansRes] = await Promise.all([
                axios.get(`${API_BASE}/roles`),
                axios.get(`${API_BASE}/permissions`),
                axios.get(`${API_BASE}/users`),
                axios.get('http://localhost:3001/api/artisans')
            ]);
            setRoles(rolesRes.data);
            setPermissions(permsRes.data);
            setUsers(usersRes.data);
            setArtisans(artisansRes.data);
        } catch (err) {
            console.error('Error fetching RBAC data', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleEditRole = (role) => {
        setEditingRole(role);
        setRoleForm({
            name: role.name,
            description: role.description || '',
            permissions: role.permissions || [],
            workbench_mode: role.workbench_mode || 'ADMIN'
        });
        setShowRoleModal(true);
    };

    const handleSaveRole = async () => {
        if (!roleForm.name) return alert('请填写角色名称');
        try {
            if (editingRole) {
                await axios.patch(`${API_BASE}/roles/${editingRole.id}`, roleForm);
            } else {
                await axios.post(`${API_BASE}/roles`, roleForm);
            }
            setShowRoleModal(false);
            fetchData();
        } catch (err) {
            alert('保存失败');
        }
    };

    const handleEditUser = (user) => {
        setEditingUser(user);
        setUserForm({
            username: user.username,
            password: '', // Keep empty unless changing
            role_id: user.role_id,
            artisan_id: user.artisan_id || ''
        });
        setShowUserModal(true);
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm('确定要永久删除此登录账号吗？该操作不可撤销。')) return;
        try {
            await axios.delete(`${API_BASE}/users/${id}`);
            fetchData();
        } catch (err) {
            alert('删除账号失败');
        }
    };

    const handleSaveUser = async () => {
        if (!userForm.username || (!editingUser && !userForm.password) || !userForm.role_id) {
            return alert('请填写完整账号信息');
        }

        // Logic check: Match role with artisan level
        if (userForm.artisan_id) {
            const selectedRole = roles.find(r => r.id === parseInt(userForm.role_id));
            const selectedArtisan = artisans.find(a => a.id === parseInt(userForm.artisan_id));

            if (selectedRole && selectedArtisan && selectedRole.name !== selectedArtisan.level) {
                const proceed = window.confirm(
                    `【安全提示】\n当前关联工匠 "${selectedArtisan.name}" 的专业职等为 [${selectedArtisan.level}]，\n但您分配的角色权限为 [${selectedRole.name}]。\n\n这可能导致权限越级或视角不匹配，是否确定要这样选择？`
                );
                if (!proceed) return;
            }
        }

        try {
            if (editingUser) {
                await axios.patch(`${API_BASE}/users/${editingUser.id}`, userForm);
            } else {
                await axios.post(`${API_BASE}/users`, userForm);
            }
            setShowUserModal(false);
            setEditingUser(null);
            setUserForm({ username: '', password: '', role_id: '', artisan_id: '' });
            fetchData();
        } catch (error) {
            alert(editingUser ? '账号更新失败' : '账号创建失败');
        }
    };

    const togglePermission = (pid) => {
        const current = [...roleForm.permissions];
        const index = current.indexOf(pid);
        if (index > -1) {
            current.splice(index, 1);
        } else {
            current.push(pid);
        }
        setRoleForm({ ...roleForm, permissions: current });
    };

    const groupedPermissions = permissions.reduce((acc, p) => {
        if (!acc[p.category]) acc[p.category] = [];
        acc[p.category].push(p);
        return acc;
    }, {});

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>加载中...</div>;

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>权限与身份安全</h1>
                    <p style={{ color: 'var(--text-muted)' }}>定义系统访问级别并为团队成员分配受控角色</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button className={activeTab === 'roles' ? 'btn-primary' : 'btn-secondary'} onClick={() => setActiveTab('roles')}>
                        <Shield size={18} /> 身份组管理
                    </button>
                    <button className={activeTab === 'users' ? 'btn-primary' : 'btn-secondary'} onClick={() => setActiveTab('users')}>
                        <Users size={18} /> 账号分配
                    </button>
                </div>
            </div>

            {activeTab === 'roles' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
                    {roles.map(role => (
                        <div key={role.id} className="glass-card" style={{ padding: '25px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                                <div>
                                    <h3 style={{ fontSize: '1.2rem' }}>{role.name}</h3>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{role.description || '系统预设角色'}</p>
                                </div>
                                <button onClick={() => handleEditRole(role)} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer' }}>
                                    <Save size={20} />
                                </button>
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {role.permissions.slice(0, 6).map(pid => (
                                    <span key={pid} style={{ fontSize: '0.7rem', padding: '3px 8px', background: 'rgba(212, 175, 55, 0.1)', color: 'var(--primary)', borderRadius: '4px' }}>
                                        {permissions.find(p => p.id === pid)?.name || pid}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                    <div onClick={() => { setEditingRole(null); setRoleForm({ name: '', description: '', permissions: [], workbench_mode: 'ADMIN' }); setShowRoleModal(true); }} className="glass-card" style={{ border: '2px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', height: '180px', color: '#94a3b8' }}>
                        <Plus size={32} />
                        <span>创建新身份组</span>
                    </div>
                </div>
            ) : (
                <div className="glass-card" style={{ padding: '0' }}>
                    <div style={{ padding: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                        <button className="btn-primary" onClick={() => setShowUserModal(true)}>
                            <Plus size={18} /> 新增登录账号
                        </button>
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ background: 'rgba(0,0,0,0.02)' }}>
                            <tr>
                                <th style={{ textAlign: 'left', padding: '15px 20px', fontSize: '0.85rem' }}>登录账号</th>
                                <th style={{ textAlign: 'left', padding: '15px 20px', fontSize: '0.85rem' }}>身份角色</th>
                                <th style={{ textAlign: 'left', padding: '15px 20px', fontSize: '0.85rem' }}>关联工匠</th>
                                <th style={{ textAlign: 'right', padding: '15px 20px', fontSize: '0.85rem' }}>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(u => (
                                <tr key={u.id} style={{ borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                                    <td style={{ padding: '15px 20px', fontWeight: 'bold' }}>{u.username}</td>
                                    <td style={{ padding: '15px 20px' }}><span className="tag tag-skilled">{u.role_name}</span></td>
                                    <td style={{ padding: '15px 20px', color: '#64748b' }}>{u.artisan_name || '--'}</td>
                                    <td style={{ padding: '15px 20px', textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                        <button className="btn-secondary" style={{ padding: '5px 12px', fontSize: '0.75rem' }} onClick={() => handleEditUser(u)}>修改</button>
                                        {u.username !== 'admin' && (
                                            <button className="btn-secondary" style={{ padding: '5px 8px', fontSize: '0.75rem', color: '#ff4d4f', borderColor: '#ff4d4f' }} onClick={() => handleDeleteUser(u.id)}>删除</button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Role Modal */}
            <Modal isOpen={showRoleModal} onClose={() => setShowRoleModal(false)} title={editingRole ? "配置身份组" : "创建新身份组"} width="600px">
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>组名称</label>
                            <input style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'transparent' }} placeholder="如：经理/工匠" value={roleForm.name} onChange={e => setRoleForm({ ...roleForm, name: e.target.value })} />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>描述</label>
                            <input style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'transparent' }} placeholder="职责范围说明" value={roleForm.description} onChange={e => setRoleForm({ ...roleForm, description: e.target.value })} />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 'bold' }}>默认登录视角 (工作台类型)</label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                            <div
                                onClick={() => setRoleForm({ ...roleForm, workbench_mode: 'ADMIN' })}
                                style={{
                                    padding: '15px', borderRadius: '12px', border: '2px solid',
                                    borderColor: roleForm.workbench_mode === 'ADMIN' ? 'var(--primary)' : '#eee',
                                    background: roleForm.workbench_mode === 'ADMIN' ? 'rgba(212, 175, 55, 0.05)' : 'white',
                                    cursor: 'pointer', transition: 'all 0.2s'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                                    <Shield size={18} color={roleForm.workbench_mode === 'ADMIN' ? 'var(--primary)' : '#94a3b8'} />
                                    <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>管理决策视角</span>
                                </div>
                                <p style={{ fontSize: '0.75rem', color: '#64748b' }}>适用于经理、调度员，查看报表与全局数据。</p>
                            </div>
                            <div
                                onClick={() => setRoleForm({ ...roleForm, workbench_mode: 'ARTISAN' })}
                                style={{
                                    padding: '15px', borderRadius: '12px', border: '2px solid',
                                    borderColor: roleForm.workbench_mode === 'ARTISAN' ? 'var(--primary)' : '#eee',
                                    background: roleForm.workbench_mode === 'ARTISAN' ? 'rgba(212, 175, 55, 0.05)' : 'white',
                                    cursor: 'pointer', transition: 'all 0.2s'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                                    <Target size={18} color={roleForm.workbench_mode === 'ARTISAN' ? 'var(--primary)' : '#94a3b8'} />
                                    <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>工匠生产视角</span>
                                </div>
                                <p style={{ fontSize: '0.75rem', color: '#64748b' }}>适用于手艺人，专注于任务领取、进度上报。</p>
                            </div>
                        </div>
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '12px', fontSize: '0.9rem', fontWeight: 'bold' }}><Target size={16} /> 权限分配</label>
                        <div style={{ maxHeight: '350px', overflowY: 'auto', display: 'grid', gap: '15px' }}>
                            {Object.entries(groupedPermissions).map(([cat, perms]) => (
                                <div key={cat}>
                                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '8px', textTransform: 'uppercase' }}>{cat}</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                        {perms.map(p => (
                                            <div key={p.id} onClick={() => togglePermission(p.id)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid', borderColor: roleForm.permissions.includes(p.id) ? 'var(--primary)' : '#eee', background: roleForm.permissions.includes(p.id) ? 'rgba(212, 175, 55, 0.05)' : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{ width: '16px', height: '16px', borderRadius: '4px', border: '1px solid #ddd', display: 'flex', alignItems: 'center', justifyContent: 'center', background: roleForm.permissions.includes(p.id) ? 'var(--primary)' : 'transparent' }}>
                                                    {roleForm.permissions.includes(p.id) && <CheckCircle2 size={12} color="white" />}
                                                </div>
                                                <span style={{ fontSize: '0.85rem' }}>{p.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <button className="btn-primary" onClick={handleSaveRole}>确认并同步权限</button>
                </div>
            </Modal>

            {/* User Modal */}
            <Modal isOpen={showUserModal} onClose={() => { setShowUserModal(false); setEditingUser(null); setUserForm({ username: '', password: '', role_id: '', artisan_id: '' }); }} title={editingUser ? "重置账号信息" : "分配系统账号"} width="450px">
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>登录用户名</label>
                        <input style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'transparent' }} placeholder="建议使用工号或姓名" value={userForm.username} onChange={e => setUserForm({ ...userForm, username: e.target.value })} />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>{editingUser ? "修改密码 (如不修改请留空)" : "设置初始密码"}</label>
                        <input type="password" style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'transparent' }} placeholder={editingUser ? "保留原密码请留空" : "登录初始密码"} value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>所属角色</label>
                            <select style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'transparent' }} value={userForm.role_id} onChange={e => setUserForm({ ...userForm, role_id: e.target.value })}>
                                <option value="">选择角色...</option>
                                {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>关联主体</label>
                            <select style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'transparent' }} value={userForm.artisan_id} onChange={e => setUserForm({ ...userForm, artisan_id: e.target.value })}>
                                <option value="">不关联</option>
                                {artisans.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                            </select>
                        </div>
                    </div>
                    <div style={{ padding: '12px', background: 'rgba(212,175,55,0.05)', borderRadius: '10px', fontSize: '0.8rem', color: '#64748b' }}>
                        关联工匠后，该账号登录将自动切换为“工匠看板”视角。
                    </div>
                    <button className="btn-primary" onClick={handleSaveUser}>确认并创建账号</button>
                </div>
            </Modal>
        </div>
    );
};

export default PermissionsPage;
