"use client";


import { MuiAction, MuiActionLink, MuiShellSurface } from '@/components/MuiUI';
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import Icon from "@/components/Icons";
import { learningMode } from "@/lib/learningDashboard";

const studentNav = [
  { href: "/dashboard", label: "Overview", mobile: "Home", icon: "home", group: "Study" },
  { href: "/timetable", label: "Study Plan", mobile: "Plan", icon: "calendar", group: "Study" },
  { href: "/subjects", label: "Subjects", mobile: "Subjects", icon: "book", group: "Study" },
  { href: "/words", label: "Words & Meanings", mobile: "Words", icon: "words", group: "Study" },
  { href: "/mock-tests", label: "Mock Tests", mobile: "Mocks", icon: "clipboard", group: "Practice" },
  { href: "/skills", label: "Skill Tracker", mobile: "Skills", icon: "target", group: "Practice" },
  { href: "/prediction", label: "Performance AI", mobile: "Predict", icon: "chart", group: "Junior AI" },
  { href: "/test-corner", label: "Adaptive Tests", mobile: "Tests", icon: "brain", group: "Junior AI" },
  { href: "/ai-tutor", label: "AI Tutor", mobile: "Tutor", icon: "chat", group: "Junior AI" },
  { href: "/profile", label: "Profile & Report", mobile: "Profile", icon: "user", group: "Account" },
];

const adminNav = [
  { href: "/admin", label: "Dashboard", mobile: "Dashboard", icon: "home", group: "Management" },
  { href: "/admin/assessments", label: "Assessments & Skills", mobile: "Assessments", icon: "clipboard", group: "Management" },
  { href: "/admin/curriculum", label: "Curriculum", mobile: "Curriculum", icon: "book", group: "Management" },
  { href: "/admin/planner", label: "Work Planner", mobile: "Planner", icon: "calendar", group: "Management" },
  { href: "/admin/learning", label: "Learning & Reports", mobile: "Reports", icon: "brain", group: "Analytics" },
];


function active(path, href) {
  return href === "/admin" ? path === href || path.startsWith("/admin/users/") : path === href || path.startsWith(href + "/");
}
function initials(profile) {
  return String(profile?.name || profile?.email || "U").trim().split(/\s+/).slice(0, 2).map(x => x[0]).join("").toUpperCase() || "U";
}
function Navigation({ nav, path, collapsed, groups, toggleGroup, onNavigate }) {
  return <nav className="crm-nav" aria-label="Workspace navigation">{[...new Set(nav.map(item => item.group))].map(group => {
    const items = nav.filter(item => item.group === group);
    const expanded = collapsed || !groups[group] || items.some(item => active(path, item.href));
    return <section className="crm-nav-group" key={group}>
      {!collapsed && <MuiAction type="button" className="crm-nav-group-toggle" aria-expanded={expanded} onClick={() => toggleGroup(group)}>{group}<span aria-hidden="true">{expanded ? "−" : "+"}</span></MuiAction>}
      {expanded && items.map(item => <MuiActionLink key={item.href} href={item.href} title={collapsed ? item.label : undefined} aria-label={item.label} aria-current={active(path,item.href) ? "page" : undefined} className={`crm-nav-link${active(path,item.href) ? " selected" : ""}`} onClick={onNavigate}><Icon name={item.icon} size={17}/>{!collapsed && <span>{item.label}</span>}</MuiActionLink>)}
    </section>;
  })}</nav>;
}
function Brand({ admin, collapsed, onClick }) {
  return <Link href={admin ? "/admin" : "/dashboard"} className="crm-brand" aria-label="Junior Genius workspace" onClick={onClick}><span className="crm-brand-mark"><Icon name="junior" size={19}/></span>{!collapsed && <span><strong>Junior Genius</strong><small>{admin ? "Administration" : "Junior learning"}</small></span>}</Link>;
}
export default function WorkspaceShell({ children }) {
  const path = usePathname();
  const router = useRouter();
  const { user, profile, loading, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [groups, setGroups] = useState({});
  const drawer = useRef(null);
  const scroll = useRef(null);
  const account = useRef(null);
  const [signingOut,setSigningOut]=useState(false);
  useEffect(()=>{const media=window.matchMedia("(min-width: 900px)");const resize=()=>{if(media.matches)drawer.current?.close();};const outside=e=>{if(account.current?.open&&!account.current.contains(e.target))account.current.open=false;};const escape=e=>{if(e.key==="Escape"&&account.current?.open){account.current.open=false;account.current.querySelector("summary")?.focus();}};media.addEventListener("change",resize);document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);return()=>{media.removeEventListener("change",resize);document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};},[]);
  useEffect(() => { try { setCollapsed(localStorage.getItem("boardtrack.sidebar.collapsed") === "true"); } catch {} }, []);
  useEffect(() => { drawer.current?.close(); if (account.current) account.current.open = false; scroll.current?.scrollTo(0, 0); }, [path]);
  const admin = path === "/admin" || path.startsWith("/admin/");
  const permitted = !loading && user && (admin ? profile?.role === "admin" : profile?.role === "student");
  if (path === "/" || path === "/login" || !permitted) return children;
  const mode=learningMode(profile?.grade);
  const primaryLabels = { '/dashboard':'My learning', '/timetable':'My study plan', '/subjects':'My subjects', '/words':'New words', '/mock-tests':'Practice scores', '/skills':'My skills', '/prediction':'Learning progress', '/test-corner':'Practice quiz', '/ai-tutor':'Ask my tutor', '/profile':'My profile & report' };
  const middleLabels = { '/mock-tests':'Practice scores', '/prediction':'Learning progress', '/test-corner':'Practice tests' };
  const nav = admin ? adminNav : studentNav.map(item => ({ ...item,
    label: (mode === 'primary' ? primaryLabels[item.href] : mode === 'middle' ? middleLabels[item.href] : null) || item.label,
    group: mode === 'primary' ? (['/dashboard','/subjects','/timetable'].includes(item.href) ? 'Learn' : ['/test-corner','/mock-tests','/skills','/words'].includes(item.href) ? 'Practise' : ['/ai-tutor','/prediction'].includes(item.href) ? 'Learning help' : 'Account') : item.group
  }));
  const current = nav.find(item => active(path, item.href));
  const name = profile?.name || "Student";
  const role = admin ? 'Administrator' : profile?.grade ? `Class ${String(profile.grade).replace(/^(class|grade)\s*/i,'')}` : 'Student';
  function toggleCollapse() { const next = !collapsed; setCollapsed(next); try { localStorage.setItem("boardtrack.sidebar.collapsed", String(next)); } catch {} }
  function toggleGroup(group) { setGroups(old => ({ ...old, [group]: !old[group] })); }
  async function signOut() { if(signingOut)return;setSigningOut(true);try{if(await logout())router.replace("/login");}finally{setSigningOut(false);} }
  const navigation = { nav, path, groups, toggleGroup };
  return <div className={`crm-workspace${collapsed ? " collapsed" : ""}`} data-learning-theme={admin ? undefined : mode}>
    <a href="#workspace-content" className="crm-skip-link" onClick={e=>{e.preventDefault();scroll.current?.focus();}}>Skip to content</a>
    <MuiShellSurface component="aside" className="crm-sidebar"><Brand admin={admin} collapsed={collapsed}/><Navigation {...navigation} collapsed={collapsed}/><MuiAction type="button" className="crm-sidebar-collapse" onClick={toggleCollapse} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}><Icon name="menu" size={18}/>{!collapsed && "Collapse sidebar"}</MuiAction></MuiShellSurface>
    <main className="crm-main">
      <MuiShellSurface component="header" className="crm-topbar"><div className="crm-topbar-start"><MuiAction type="button" className="crm-mobile-trigger" aria-label="Open navigation" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><Icon name="menu" size={20}/></MuiAction><span className="crm-module">{admin ? "Administration" : "My learning"}</span><span className="crm-topbar-divider" aria-hidden="true"/><span className="crm-route-name">{current?.label || "Junior Genius"}</span></div>
        <details className="crm-account" ref={account}><summary aria-label="Account menu"><span className="crm-avatar">{initials(profile)}</span><span className="crm-account-name"><strong>{name}</strong><small>{role}</small></span><Icon name="chevron" size={14}/></summary><div className="crm-account-menu"><span className="crm-account-email">{profile?.email || name}</span>{!admin && <Link href="/profile" onClick={() => { account.current.open = false; }}>Profile &amp; Report</Link>}<MuiAction type="button" onClick={signOut} disabled={signingOut}><Icon name="logout" size={16}/> Sign out</MuiAction></div></details>
      </MuiShellSurface>
      <div className="crm-route-body" id="workspace-content" tabIndex={-1} ref={scroll} aria-label="Page content">{children}</div>
    </main>
    <dialog className="crm-drawer" ref={drawer} aria-label="Navigation menu" onClick={e => { if (e.target === e.currentTarget) drawer.current?.close(); }}><MuiShellSurface className="crm-drawer-inner"><div className="crm-drawer-header"><Brand admin={admin} onClick={() => drawer.current?.close()}/><MuiAction type="button" className="crm-icon-button" onClick={() => drawer.current?.close()} aria-label="Close navigation"><Icon name="close" size={20}/></MuiAction></div><Navigation {...navigation} onNavigate={() => drawer.current?.close()}/><MuiAction type="button" className="crm-sidebar-collapse" onClick={signOut} disabled={signingOut}><Icon name="logout" size={18}/> Sign out</MuiAction></MuiShellSurface></dialog>
  </div>;
}
