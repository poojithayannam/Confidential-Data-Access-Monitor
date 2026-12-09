import { useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'
import { Activity, Bell, ChevronDown, CircleAlert, Download, LayoutDashboard, LogOut, Search, Settings, ShieldCheck, UserRound, Users, FileWarning, Eye, LockKeyhole, Menu, X } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import './App.css'

const demoActivities = [
  { id: 1, employee: 'Sarah Chen', department: 'Finance', activityType: 'Screenshot Detected', resource: 'Q4 Salary Report.xlsx', risk: 'Critical', status: 'Investigating', timestamp: new Date().toISOString() },
  { id: 2, employee: 'Marcus Lee', department: 'Engineering', activityType: 'Bulk Data Export', resource: 'Customer PII Dataset', risk: 'High', status: 'Open', timestamp: new Date(Date.now() - 14 * 60000).toISOString() },
  { id: 3, employee: 'Priya Shah', department: 'Human Resources', activityType: 'Unauthorized Access', resource: 'Employee Medical Records', risk: 'High', status: 'Investigating', timestamp: new Date(Date.now() - 28 * 60000).toISOString() },
  { id: 4, employee: 'Daniel Kim', department: 'Sales', activityType: 'Normal Data Access', resource: 'CRM Customer Records', risk: 'Low', status: 'Resolved', timestamp: new Date(Date.now() - 42 * 60000).toISOString() },
  { id: 5, employee: 'Emma Wilson', department: 'Operations', activityType: 'Unusual Download', resource: 'Vendor Contract Archive', risk: 'Medium', status: 'Open', timestamp: new Date(Date.now() - 56 * 60000).toISOString() },
]

const chartData = [
  { time: '08:00', critical: 3, high: 8 }, { time: '10:00', critical: 5, high: 11 },
  { time: '12:00', critical: 4, high: 9 }, { time: '14:00', critical: 8, high: 13 },
  { time: '16:00', critical: 6, high: 10 }, { time: '18:00', critical: 9, high: 15 },
]

function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@cdam.com')
  const [password, setPassword] = useState('Admin@123')
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      if (response.ok) {
        const data = await response.json()
        onLogin(data.access_token, data.user)
        return
      }
    } catch (_) {}
    if (email && password) onLogin('demo-token', { name: 'Alex Morgan', role: 'Administrator' })
    else setError('Enter your credentials')
  }

  return <main className="login-page"><section className="login-visual"><div className="brand-lock"><ShieldCheck size={34}/></div><div><p className="eyebrow">Enterprise security</p><h1>Protect what matters.<br/><span>Monitor every access.</span></h1><p className="login-copy">Continuous visibility into confidential data activity across your organization.</p></div></section><section className="login-panel"><form className="login-card" onSubmit={submit}><div className="mini-brand"><ShieldCheck/><b>CDAM</b></div><h2>Welcome back</h2><p>Sign in to your monitoring console</p><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<div className="password-field"><input type="password" value={password} onChange={e=>setPassword(e.target.value)}/><Eye size={17}/></div></label>{error && <small className="login-error">{error}</small>}<button className="login-button" type="submit">Sign in <LockKeyhole size={17}/></button><small className="demo-note">Demo: admin@cdam.com / Admin@123</small></form></section></main>
}

function App() {
  const [loggedIn, setLoggedIn] = useState(() => localStorage.getItem('cdam-auth') === 'true')
  const [activities, setActivities] = useState(demoActivities)
  const [activeMenu, setActiveMenu] = useState('Overview')
  const [search, setSearch] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [newAlert, setNewAlert] = useState(true)

  useEffect(() => {
    if (!loggedIn) return
    const socket = io('http://localhost:5000', { transports: ['websocket', 'polling'] })
    socket.on('new_alert', (event) => setActivities(current => [event, ...current]))
    return () => socket.disconnect()
  }, [loggedIn])

  const login = (token, user) => { localStorage.setItem('cdam-auth', 'true'); localStorage.setItem('cdam-user', JSON.stringify(user)); setLoggedIn(true) }
  const logout = () => { localStorage.removeItem('cdam-auth'); setLoggedIn(false) }
  const filtered = useMemo(() => activities.filter(a => `${a.employee} ${a.resource} ${a.department}`.toLowerCase().includes(search.toLowerCase())), [activities, search])

  if (!loggedIn) return <Login onLogin={login}/>

  const navItems = [['Overview', LayoutDashboard], ['Live Activity', Activity], ['Screenshot Monitoring', ShieldCheck], ['Investigations', CircleAlert], ['Employees', Users], ['Reports', Download], ['Settings', Settings]]

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'open' : ''}`}><div className="sidebar-brand"><div className="brand-mark"><ShieldCheck/></div><div><b>CDAM</b><span>Security Console</span></div><button className="nav-close" onClick={()=>setMobileNav(false)}><X/></button></div><nav>{navItems.map(([name, Icon]) => <button key={name} className={activeMenu === name ? 'active' : ''} onClick={()=>{setActiveMenu(name);setMobileNav(false)}}><Icon size={18}/><span>{name}</span>{name === 'Investigations' && <em>8</em>}</button>)}</nav><div className="sidebar-footer"><div className="user-avatar">AM</div><div><b>Alex Morgan</b><span>Administrator</span></div><button onClick={logout}><LogOut size={17}/></button></div></aside>
    {mobileNav && <button className="nav-backdrop" aria-label="Close menu" onClick={()=>setMobileNav(false)}/>} 
    <main className="main-content"><header className="topbar"><button className="menu-button" onClick={()=>setMobileNav(true)}><Menu/></button><div className="top-tabs"><button className="active">Dashboard</button><button>Endpoints</button><button>Employees</button><button>Privacy</button><button>Alerts</button></div><div className="top-actions"><label className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search activity..."/></label><button className={`notification ${newAlert ? 'has-alert' : ''}`} onClick={()=>setNewAlert(false)}><Bell size={20}/>{newAlert && <i/>}</button><div className="profile-chip"><div>AM</div><span><b>Alex Morgan</b><small>Administrator</small></span><ChevronDown size={15}/></div></div></header>

    <div className="dashboard"><section className="stats-grid"><article className="stat-card"><div className="stat-icon red"><CircleAlert/></div><div><span>Critical alerts</span><strong>12</strong><small className="up">↑ 8.2% <b>vs last week</b></small></div></article><article className="stat-card"><div className="stat-icon amber"><FileWarning/></div><div><span>High-risk events</span><strong>34</strong><small className="up">↑ 12.5% <b>vs last week</b></small></div></article><article className="stat-card"><div className="stat-icon blue"><Users/></div><div><span>Employees monitored</span><strong>248</strong><small className="neutral"><i/> 96% active today</small></div></article><article className="stat-card"><div className="stat-icon purple"><Activity/></div><div><span>Open investigations</span><strong>8</strong><small className="down">↓ 2 <b>from yesterday</b></small></div></article></section>

    <section className="analytics-grid"><article className="panel risk-panel"><div className="panel-heading"><div><h2>Risk activity</h2><p>Event volume over time</p></div><button>Today <ChevronDown size={14}/></button></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ left: -20, right: 8 }}><defs><linearGradient id="critical" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef5a67" stopOpacity={0.25}/><stop offset="95%" stopColor="#ef5a67" stopOpacity={0}/></linearGradient><linearGradient id="high" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6c82ef" stopOpacity={0.18}/><stop offset="95%" stopColor="#6c82ef" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#242a37"/><XAxis dataKey="time" tickLine={false} axisLine={false} tick={{fontSize:11,fill:'#8b93a7'}}/><YAxis tickLine={false} axisLine={false} tick={{fontSize:11,fill:'#8b93a7'}}/><Tooltip/><Area type="monotone" dataKey="critical" stroke="#ef5a67" fill="url(#critical)" strokeWidth={2}/><Area type="monotone" dataKey="high" stroke="#6c82ef" fill="url(#high)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="dot critical"/> Critical risk</span><span><i className="dot high"/> High risk</span></div></article>

    <article className="panel alert-panel"><div className="panel-heading"><div><h2>Live alerts</h2><p>Real-time security events</p></div><span className="live-dot"><i/> Live</span></div><div className="alert-list">{activities.slice(0,3).map((item,index)=><div className="alert-item" key={item.id || index}><div className={`alert-symbol ${item.risk?.toLowerCase()}`}><FileWarning/></div><div><b>{item.activityType}</b><p>{item.employee} · {item.department}</p><small>{item.resource}</small></div><time>{index === 0 ? 'Just now' : `${index * 14}m ago`}</time></div>)}</div><button className="view-all">View all alerts</button></article></section>

    <section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest monitored employee actions</p></div><button className="export-button"><Download size={15}/> Export</button></div><div className="table-wrap"><table><thead><tr><th>Employee</th><th>Activity</th><th>Resource</th><th>Risk level</th><th>Status</th><th>Time</th></tr></thead><tbody>{filtered.slice(0,8).map(item=><tr key={item.id}><td><div className="employee"><div>{item.employee.split(' ').map(n=>n[0]).join('')}</div><span><b>{item.employee}</b><small>{item.department}</small></span></div></td><td>{item.activityType}</td><td className="resource">{item.resource}</td><td><span className={`risk ${item.risk?.toLowerCase()}`}>{item.risk}</span></td><td><span className={`status ${item.status?.toLowerCase()}`}><i/>{item.status}</span></td><td>{new Date(item.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</td></tr>)}</tbody></table></div></section></div></main>
  </div>
}

export default App
