import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Package,
  BarChart3,
  Settings,
  Bell,
  Search,
  UserCircle,
  ShoppingBag,
  Box,
  Shield,
  FileText
} from 'lucide-react';
import AdminDashboard from './pages/AdminDashboard';
import ArtisanDashboard from './pages/ArtisanDashboard';
import OrdersPage from './pages/OrdersPage';
import ProductsPage from './pages/ProductsPage';
import ArtisansPage from './pages/ArtisansPage';
import FinancePage from './pages/FinancePage';
import TaxPolicyPage from './pages/TaxPolicyPage';
import OrderDetailPage from './pages/OrderDetailPage';
import ProductDetailPage from './pages/ProductDetailPage';
import ArtisanDetailPage from './pages/ArtisanDetailPage';
import PermissionsPage from './pages/PermissionsPage';
import LoginPage from './pages/LoginPage';
import ReportsPage from './pages/ReportsPage';
import RiskWarningsPage from './pages/RiskWarningsPage';

const Sidebar = ({ user, onLogout }) => {
  const location = useLocation();
  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: user.artisan_id ? '我的工作台' : '全局概览', path: '/', permission: 'MENU_DASHBOARD' },
    { icon: <ShoppingBag size={20} />, label: user.artisan_id ? '任务订单库' : '订单调度', path: '/orders', permission: 'MENU_ORDERS' },
    { icon: <Box size={20} />, label: '产品 & 物料', path: '/products', permission: 'MENU_PRODUCTS' },
    { icon: <Users size={20} />, label: '工匠管理', path: '/artisans', permission: 'MENU_ARTISAN' },
    { icon: <BarChart3 size={20} />, label: '财务采购', path: '/finance', permission: 'MENU_FINANCE' },
    { icon: <Shield size={20} />, label: '税务政策', path: '/tax', permission: 'MENU_TAX' },
    { icon: <Settings size={20} />, label: '权限设置', path: '/settings', permission: 'MENU_SETTINGS' },
  ];

  // Filter menu based on user permissions
  const visibleItems = menuItems.filter(item => user.permissions.includes(item.permission));

  return (
    <div className="sidebar">
      <div style={{ padding: '20px 0', textAlign: 'center', marginBottom: '30px' }}>
        <h2 style={{ color: 'var(--primary)', letterSpacing: '2px' }}>大足石韵工坊</h2>
        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>智慧文创管理系统</p>
      </div>
      <nav>
        {visibleItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 20px',
              textDecoration: 'none',
              color: location.pathname === item.path ? 'var(--primary)' : 'var(--text-main)',
              background: location.pathname === item.path ? 'rgba(212, 175, 55, 0.1)' : 'transparent',
              borderRadius: '8px',
              marginBottom: '4px',
              fontWeight: location.pathname === item.path ? '600' : '400',
              transition: 'all 0.3s'
            }}
          >
            {item.icon}
            {item.label}
          </Link>
        ))}
      </nav>

      <div style={{ position: 'absolute', bottom: '20px', left: '20px', right: '20px' }}>
        <div style={{
          background: 'rgba(212, 175, 55, 0.05)',
          padding: '15px',
          borderRadius: '16px',
          border: '1px solid rgba(212, 175, 55, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontWeight: 'bold'
            }}>
              {user.username.substring(0, 1).toUpperCase()}
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', fontWeight: '800' }}>{user.username}</p>
              <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{user.role_name}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            style={{
              width: '100%',
              padding: '8px',
              fontSize: '0.75rem',
              background: 'transparent',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              cursor: 'pointer',
              color: '#64748b'
            }}
          >
            退出系统登录
          </button>
        </div>
      </div>
    </div>
  );
};

const Header = ({ user }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ artisans: [], products: [], orders: [] });
  const [showResults, setShowResults] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const API_BASE = 'http://localhost:3001/api';

  const fetchNotifications = async () => {
    try {
      const res = await axios.get(`${API_BASE}/notifications`, {
        params: { user_id: user.id, is_admin: user.workbench_mode === 'ADMIN' }
      });
      setNotifications(res.data);
    } catch (err) {
      console.error('Fetch notifications error', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user.id]);

  const markAsRead = async (id) => {
    try {
      await axios.patch(`${API_BASE}/notifications/${id}/read`);
      fetchNotifications();
    } catch (err) { console.error(err); }
  };

  const markAllRead = async () => {
    try {
      await axios.patch(`${API_BASE}/notifications/read-all`, {
        user_id: user.id,
        is_admin: user.workbench_mode === 'ADMIN'
      });
      fetchNotifications();
    } catch (err) { console.error(err); }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  useEffect(() => {
    if (user.role_name === '石初匠') return; // Restriction test

    if (query.length < 1) {
      setResults({ artisans: [], products: [], orders: [] });
      setShowResults(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const [artisansRes, productsRes, ordersRes] = await Promise.all([
          axios.get(`${API_BASE}/artisans`),
          axios.get(`${API_BASE}/products`),
          axios.get(`${API_BASE}/orders`)
        ]);

        const artisans = artisansRes.data.filter(a => a.name.includes(query) || (a.tags && a.tags.includes(query)));
        const products = productsRes.data.filter(p => p.name.includes(query));
        const orders = ordersRes.data.filter(o =>
          o.spu_name.includes(query) ||
          o.sku_name.includes(query) ||
          (o.artisan_name && o.artisan_name.includes(query)) ||
          o.id.toString().includes(query)
        );

        setResults({ artisans, products, orders });
        setShowResults(true);
      } catch (err) {
        console.error('Search error', err);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setShowResults(false);
    setQuery('');
  }, [location.pathname]);

  const handleResultClick = (path) => {
    navigate(path);
    setShowResults(false);
    setQuery('');
  };

  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '30px',
      position: 'relative',
      zIndex: 100
    }}>
      <div style={{ position: 'relative' }}>
        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={18} />
        <input
          type="text"
          placeholder="搜索订单、产品或工匠..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.length > 0 && setShowResults(true)}
          style={{
            padding: '10px 15px 10px 40px',
            borderRadius: '10px',
            border: '1px solid var(--glass-border)',
            background: 'var(--card-bg)',
            width: '400px',
            outline: 'none',
            fontSize: '0.9rem',
            transition: 'all 0.3s'
          }}
        />

        {showResults && (
          <div className="glass-card" style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            marginTop: '10px',
            padding: '15px',
            maxHeight: '400px',
            overflowY: 'auto',
            zIndex: 1000,
            background: 'white',
            boxShadow: '0 10px 25px rgba(0,0,0,0.1)'
          }}>
            {results.artisans.length === 0 && results.products.length === 0 && results.orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>未找到相关结果</div>
            ) : (
              <>
                {results.artisans.length > 0 && (
                  <div style={{ marginBottom: '15px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>工匠</div>
                    {results.artisans.slice(0, 3).map(a => (
                      <div key={a.id} onClick={() => handleResultClick(`/artisans/${a.id}`)} style={{ padding: '8px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }} className="search-result-item">
                        <Users size={14} color="var(--primary)" />
                        <span style={{ fontSize: '0.85rem' }}>{a.name} ({a.level})</span>
                      </div>
                    ))}
                  </div>
                )}
                {results.products.length > 0 && (
                  <div style={{ marginBottom: '15px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>产品</div>
                    {results.products.slice(0, 3).map(p => (
                      <div key={p.id} onClick={() => handleResultClick(`/products/${p.id}`)} style={{ padding: '8px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }} className="search-result-item">
                        <Box size={14} color="var(--primary)" />
                        <span style={{ fontSize: '0.85rem' }}>{p.name} - {p.category}</span>
                      </div>
                    ))}
                  </div>
                )}
                {results.orders.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>订单</div>
                    {results.orders.slice(0, 5).map(o => (
                      <div key={o.id} onClick={() => handleResultClick(`/orders/${o.id}`)} style={{ padding: '8px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }} className="search-result-item">
                        <ShoppingBag size={14} color="var(--primary)" />
                        <span style={{ fontSize: '0.85rem' }}>#{o.id} {o.spu_name} - {o.artisan_name || '待分配'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
        <div style={{ position: 'relative' }}>
          <div onClick={() => setShowNotifications(!showNotifications)} style={{ position: 'relative', cursor: 'pointer', padding: '5px' }}>
            <Bell size={24} style={{ color: showNotifications ? 'var(--primary)' : 'var(--text-muted)' }} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: '2px', right: '2px',
                background: '#ff4d4f', color: 'white', minWidth: '16px', height: '16px',
                borderRadius: '8px', border: '2px solid white', fontSize: '10px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', padding: '0 2px'
              }}>{unreadCount}</span>
            )}
          </div>

          {showNotifications && (
            <div className="glass-card" style={{
              position: 'absolute', top: '100%', right: 0, marginTop: '15px',
              width: '320px', maxHeight: '450px', display: 'flex', flexDirection: 'column',
              padding: '0', zIndex: 1000, overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.15)'
            }}>
              <div style={{ padding: '15px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
                <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>系统通知 ({unreadCount})</span>
                {unreadCount > 0 && <span onClick={markAllRead} style={{ fontSize: '0.75rem', color: 'var(--primary)', cursor: 'pointer' }}>全部忽略</span>}
              </div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '40px 20px', textAlign: 'center', color: '#94a3b8' }}>
                    <Bell size={32} style={{ opacity: 0.2, marginBottom: '10px' }} />
                    <p style={{ fontSize: '0.8rem' }}>暂无新通知</p>
                  </div>
                ) : (
                  notifications.map(note => (
                    <div
                      key={note.id}
                      onClick={() => {
                        if (note.link) navigate(note.link);
                        markAsRead(note.id);
                        setShowNotifications(false);
                      }}
                      style={{
                        padding: '15px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer',
                        background: note.is_read ? 'white' : 'rgba(212, 175, 55, 0.03)',
                        transition: 'all 0.2s', position: 'relative'
                      }}
                      className="notification-item"
                    >
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <div style={{
                          width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: note.type === 'ORDER' ? '#eff6ff' : note.type === 'MATERIAL' ? '#fff7ed' : note.type === 'REPORT' ? '#f0fdf4' : '#f1f5f9'
                        }}>
                          {note.type === 'ORDER' ? <ShoppingBag size={14} color="#3b82f6" /> :
                            note.type === 'MATERIAL' ? <Box size={14} color="#f59e0b" /> :
                              note.type === 'REPORT' ? <BarChart3 size={14} color="#10b981" /> :
                                <Bell size={14} color="#64748b" />}
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: '0.85rem', fontWeight: note.is_read ? '500' : '700', margin: '0 0 4px 0', color: '#1e293b' }}>{note.title}</p>
                          <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0, lineHeight: '1.4' }}>{note.content}</p>
                          <p style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: '6px' }}>{new Date(note.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                      {!note.is_read && <div style={{ position: 'absolute', top: '15px', right: '15px', width: '6px', height: '6px', background: 'var(--primary)', borderRadius: '50%' }}></div>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ fontSize: '0.85rem', fontWeight: 'bold', margin: 0 }}>{user.role_name}</p>
          <p style={{ fontSize: '0.7rem', color: '#22c55e', margin: 0 }}>在线</p>
        </div>
      </div>
    </header>
  );
};

const ProtectedRoute = ({ element, permission, user }) => {
  if (!user.permissions.includes(permission)) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <Shield size={48} color="#ff4d4f" style={{ marginBottom: '20px', opacity: 0.5 }} />
        <h2 style={{ color: '#1e293b' }}>访问受限</h2>
        <p style={{ color: '#64748b', marginTop: '10px' }}>您没有权限访问此模块，请联系系统管理员。</p>
        <button className="btn-primary" style={{ marginTop: '20px' }} onClick={() => window.location.href = '/'}>返回工作台</button>
      </div>
    );
  }
  return element;
};

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('dazu_user');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    // Sync user data with server on mount/refresh
    const syncUser = async () => {
      if (user && user.id) {
        try {
          const res = await axios.get(`http://localhost:3001/api/auth/refresh/${user.id}`);
          setUser(res.data);
          localStorage.setItem('dazu_user', JSON.stringify(res.data));
        } catch (err) {
          console.error('Failed to sync user session', err);
          if (err.response && err.response.status === 404) {
            handleLogout();
          }
        }
      }
    };
    syncUser();
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('dazu_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('dazu_user');
  };

  if (!user) {
    return <LoginPage onLoginSuccess={handleLogin} />;
  }

  return (
    <Router>
      <div style={{ display: 'flex' }}>
        <Sidebar user={user} onLogout={handleLogout} />
        <main className="main-content">
          <Header user={user} />
          <Routes>
            <Route path="/" element={(user.workbench_mode === 'ARTISAN' && user.artisan_id) ? <ArtisanDashboard user={user} /> : <AdminDashboard user={user} />} />

            {/* Common protected routes or specifically allowed for both if they have permissions */}
            <Route path="/orders" element={<ProtectedRoute user={user} permission="MENU_ORDERS" element={<OrdersPage user={user} />} />} />
            <Route path="/orders/:id" element={<ProtectedRoute user={user} permission="MENU_ORDERS" element={<OrderDetailPage user={user} />} />} />

            <Route path="/products" element={<ProtectedRoute user={user} permission="MENU_PRODUCTS" element={<ProductsPage user={user} />} />} />
            <Route path="/products/:id" element={<ProtectedRoute user={user} permission="MENU_PRODUCTS" element={<ProductDetailPage user={user} />} />} />

            {/* Admin only routes */}
            <Route path="/artisans" element={<ProtectedRoute user={user} permission="MENU_ARTISAN" element={<ArtisansPage user={user} />} />} />
            <Route path="/artisans/:id" element={<ProtectedRoute user={user} permission="MENU_ARTISAN" element={<ArtisanDetailPage user={user} />} />} />

            <Route path="/finance" element={<ProtectedRoute user={user} permission="MENU_FINANCE" element={<FinancePage user={user} />} />} />
            <Route path="/reports" element={<ProtectedRoute user={user} permission="MENU_FINANCE" element={<ReportsPage user={user} />} />} />
            <Route path="/tax" element={<ProtectedRoute user={user} permission="MENU_TAX" element={<TaxPolicyPage user={user} />} />} />
            <Route path="/risks" element={<ProtectedRoute user={user} permission="MENU_DASHBOARD" element={<RiskWarningsPage user={user} />} />} />

            <Route path="/settings" element={<ProtectedRoute user={user} permission="MENU_SETTINGS" element={<PermissionsPage />} />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
