"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, Bell, Blocks, Check, ChevronDown, Clock3, Code2, Command, ExternalLink, Github, Globe2, LayoutDashboard, LifeBuoy, Loader2, Plus, Search, Settings2, ShieldCheck, Sparkles, Trash2, X, Zap, RefreshCw } from "lucide-react";

type Project = { id:string; name:string; owner:string; repository:string; repository_url:string; status:string; created_at:string };
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export default function Home() {
 const [projects,setProjects]=useState<Project[]>([]);
 const [query,setQuery]=useState("");
 const [repo,setRepo]=useState("");
 const [modal,setModal]=useState(false);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [apiOnline,setApiOnline]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 const [active,setActive]=useState("Overview");
 const [deleting,setDeleting]=useState("");
 const notify=(message:string)=>{setNotice(message);window.setTimeout(()=>setNotice(""),4500)};
 const loadProjects=useCallback(async()=>{
   setLoading(true);setError("");
   try { const response=await fetch(API+"/api/projects"); if(!response.ok)throw new Error("API returned "+response.status);
     const data=await response.json();setProjects(data.items||[]);setApiOnline(true);
   } catch {setApiOnline(false);setError("API se connection nahi ho raha. Backend ko port 8000 par start karein.");}
   finally {setLoading(false);}
 },[]);
 useEffect(()=>{void loadProjects();},[loadProjects]);
 const filtered=useMemo(()=>projects.filter(p=>(p.name+" "+p.owner+"/"+p.repository).toLowerCase().includes(query.toLowerCase())),[projects,query]);
 async function add(e:React.FormEvent){
   e.preventDefault();if(!repo.trim())return;setBusy(true);setError("");
   try {setError("Checking public GitHub repository...");const check=await fetch(API+"/api/repositories/verify?repository_url="+encodeURIComponent(repo.trim()));const checked=await check.json();if(!check.ok)throw new Error(checked.detail||"Repository verification failed.");const response=await fetch(API+"/api/projects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({repository_url:repo.trim()})});
     const data=await response.json();if(!response.ok)throw new Error(data.detail||"Could not add repository.");
     setRepo("");setModal(false);await loadProjects();notify("Verified "+checked.full_name+" and added it to your workspace.");
   } catch(err){setError(err instanceof Error?err.message:"Something went wrong.");}
   finally{setBusy(false);}
 }
 async function remove(id:string){
   if(!window.confirm("Remove this project from your HostWeb workspace?"))return;
   setDeleting(id);
   try{const response=await fetch(API+"/api/projects/"+encodeURIComponent(id),{method:"DELETE"});const data=await response.json();if(!response.ok)throw new Error(data.detail||"Delete failed.");setProjects(p=>p.filter(x=>x.id!==id));notify("Project removed.");}
   catch(err){notify(err instanceof Error?err.message:"Could not remove project.");}
   finally{setDeleting("");}
 }
 const nav=[["Overview",LayoutDashboard],["Projects",Blocks],["Deployments",Activity],["Domains",Globe2],["Usage",Zap],["Settings",Settings2]] as const;
 return <main className="shell">
 <aside className="sidebar"><a className="brand" href="#"><span className="brandmark"><Command/></span><span>host<span className="accent">web</span><small>DEPLOYMENT CLOUD</small></span></a>
 <div className="workspace"><b>N</b><span><strong>Personal workspace</strong><small>Free plan · MVP</small></span><ChevronDown size={15}/></div><label>WORKSPACE</label>
 <nav>{nav.map(([n,I])=><button key={n} className={active===n?"selected":""} onClick={()=>setActive(n)}><I size={17}/>{n}{n==="Projects"&&<i>{projects.length}</i>}</button>)}</nav>
 <div className="sidebottom"><div className="upgrade"><Sparkles/><strong>Build something great</strong><p>Your next idea is one deploy away.</p><button onClick={()=>setModal(true)}>Connect a repo <ArrowUpRight size={14}/></button></div><button className="help"><LifeBuoy size={16}/> Help & support</button><div className="user"><b>NA</b><span><strong>HostWeb workspace</strong><small>Free workspace</small></span><ChevronDown size={14}/></div></div></aside>
 <section className="main"><header><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="right"><span className="system"><i style={{background:apiOnline?"#50d49d":"#e8ae59"}}/> {apiOnline?"API connected":"API offline"}</span><button className="iconbutton" onClick={()=>void loadProjects()} aria-label="Refresh"><RefreshCw size={17}/></button><Bell size={18}/><b className="avatar">NA</b></div></header>
 <div className="content"><div className="welcome"><div><label className="eyebrow">● YOUR COMMAND CENTER</label><h1>Good things are <em>shipping.</em></h1><p>Your projects, repository connections, and platform workspace — in one place.</p></div><button className="primary" onClick={()=>setModal(true)}><Plus size={17}/> Add new project</button></div>
 <section className="hero"><div className="herocopy"><small><Sparkles size={13}/> THE HOSTWEB WAY</small><h2>From code to cloud.<br/><em>Without the chaos.</em></h2><p>One connected workflow for everything you build.</p><button onClick={()=>setModal(true)}>Connect your GitHub repo <ArrowUpRight size={14}/></button></div><div className="art"><div className="orbit one"/><div className="orbit two"/><div className="cube"><Command size={40}/></div><span className="chip git"><Github size={14}/> GitHub</span><span className="chip build"><Check size={14}/> Repo connected</span><span className="chip cloud"><Globe2 size={14}/> Cloud-ready</span></div></section>
 <div className="sectionhead"><div><h2>Workspace overview</h2><p>Live data from your HostWeb API</p></div><button className="date" onClick={()=>void loadProjects()}><RefreshCw size={13}/> Refresh</button></div>
 <div className="stats"><article><div>Connected projects <Blocks/></div><strong>{String(projects.length).padStart(2,"0")}</strong><small>Repositories in this workspace</small></article><article><div>Deployments <Activity/></div><strong>—</strong><small>Deployment engine coming next</small></article><article><div>Build minutes <Clock3/></div><strong>—</strong><small>Usage tracking not enabled</small></article><article><div>API status <ShieldCheck/></div><strong className="apiword">{apiOnline?"Online":"Offline"}</strong><small>{apiOnline?"Backend responding":"Start FastAPI on port 8000"}</small></article></div>
 {error&&<div className="notice error"><Activity size={15}/>{error}</div>}
 <div className="columns"><section className="panel"><div className="panelhead"><div><h2>Your projects</h2><p>GitHub repositories connected to this workspace</p></div><button className="link" onClick={()=>setActive("Projects")}>View all ↗</button></div>
 <div className="toolbar"><div className="search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects..."/></div><button className="filter" onClick={()=>void loadProjects()}><RefreshCw size={13}/> Refresh</button></div>
 {loading?<div className="empty"><Loader2 className="spin"/> Loading your projects...</div>:filtered.map(p=><div className="project" key={p.id}><div className="projecticon violet"><Code2 size={18}/></div><div className="projectname"><b>{p.name}</b><small><Github size={12}/> {p.owner}/{p.repository}</small></div><span className="state"><i className="connected"/>Connected</span><a className="repoopen" href={p.repository_url} target="_blank" rel="noreferrer" aria-label="Open GitHub repository"><ExternalLink size={14}/></a><button className="remove" onClick={()=>void remove(p.id)} disabled={deleting===p.id} aria-label="Remove project">{deleting===p.id?<Loader2 size={14}/>:<Trash2 size={14}/>}</button></div>)}
 {!loading&&!filtered.length&&<div className="empty">{projects.length?"No matching projects.":"No repositories yet. Connect your first GitHub project to get started."}</div>}
 <button className="addrow" onClick={()=>setModal(true)}><Plus size={15}/> Connect a repository</button></section>
 <section className="panel activity"><div className="panelhead"><div><h2>Platform activity</h2><p>What is available right now</p></div><span>···</span></div>
 <div className="event"><i className="ok"><Check size={14}/></i><div><b>Workspace dashboard ready</b><p>Responsive project workspace</p><small>Available now</small></div></div>
 <div className="event"><i className="new"><Github size={14}/></i><div><b>GitHub URL registration</b><p>Public repository validation and storage</p><small>Available now</small></div></div>
 <div className="event"><i className="wait"><Clock3 size={14}/></i><div><b>Build and deploy workers</b><p>Secure execution infrastructure</p><small>In development</small></div></div>
 <div className="event"><i className="secure"><ShieldCheck size={14}/></i><div><b>Security-first architecture</b><p>Isolated builds are a release requirement</p><small>Roadmap</small></div></div></section></div>
 <footer><span>© 2026 HostWeb · Built for what’s next.</span><span><i/> {apiOnline?"API operational":"API not connected"}　 ·　 <a href="https://github.com/ansarinaeem5558-afk/HostWeb" target="_blank" rel="noreferrer">GitHub ↗</a>　 <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer">API docs ↗</a></span></footer>
 </div></section>
 {notice&&<div className="toast"><Check size={16}/>{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
 {modal&&<div className="backdrop" onClick={()=>setModal(false)}><section className="modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setModal(false)}><X/></button><div className="modalicon"><Github size={22}/></div><label className="eyebrow">CONNECT A REPOSITORY</label><h2>Bring your code to HostWeb.</h2><p>Add a public GitHub repository to your workspace. Private repository access will arrive with GitHub OAuth.</p><form onSubmit={add}><label>Git repository URL</label><div className="repo"><Github size={16}/><input autoFocus value={repo} onChange={e=>setRepo(e.target.value)} placeholder="https://github.com/username/project"/></div><small><ShieldCheck size={14}/> Paste a GitHub URL. Private-repo authorization is not connected yet.</small>{error&&<p className="formerror">{error}</p>}<button className="primary submit" disabled={!repo.trim()||busy||!apiOnline}>{busy?<><Loader2 size={16}/> Connecting...</>:<><Plus size={16}/> Add project</>}</button></form><p className="warning">Connected means registered in your workspace — it does not mean the repository has been built or deployed.</p></section></div>}
 </main>;
}
