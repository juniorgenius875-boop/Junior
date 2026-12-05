"use client";

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Avatar, Box, Button, Card, Divider, InputAdornment, LinearProgress, MenuItem, Skeleton, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography } from '@mui/material';
import RequireAuth from '@/components/RequireAuth';
import Icon from '@/components/Icons';
import { adminApi } from '@/lib/api';
import { istDate } from '@/lib/schedule.mjs';
import { saveSettings } from '@/lib/firestore';
import { adminTones } from '@/components/admin/AdminMuiTheme';
import { percent, metricGrid, panelGrid, formGrid, MetricCard, Panel, Progress, Status, Empty } from '@/components/admin/DashboardUI';

function initials(name='S') { return String(name||'S').trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase()||'S'; }
function relativeTime(value) {
  if (!value) return 'No recent activity';
  const diff=Date.now()-new Date(value).getTime();
  if (!Number.isFinite(diff)) return '—';
  const minutes=Math.max(0,Math.floor(diff/60000));
  if (minutes<1) return 'Just now';
  if (minutes<60) return `${minutes}m ago`;
  const hours=Math.floor(minutes/60);
  return hours<24?`${hours}h ago`:`${Math.floor(hours/24)}d ago`;
}
function activityLabel(action='') { return String(action).replaceAll('_',' ').replace(/\b\w/g,l=>l.toUpperCase()); }
function StudentAvatar({ name }) { return <Avatar sx={{width:34,height:34,bgcolor:'#eaf2ff',color:'#185db9',fontSize:12,fontWeight:600}}>{initials(name)}</Avatar>; }
function StudentLink({ student, withDetails=false }) {
  return <Stack direction="row" spacing={1.25} alignItems="center" sx={{minWidth:0}}>
    <StudentAvatar name={student.name}/><Box sx={{minWidth:0,overflowWrap:'anywhere'}}>
      <Typography component={Link} href={`/admin/users/${student.id}`} variant="body2" sx={{fontWeight:600,color:'primary.dark','&:hover':{textDecoration:'underline'}}}>{student.name}</Typography>
      <Typography variant="caption" component="div" color="text.secondary">{withDetails?(student.grade?`Class ${String(student.grade).replace(/^(class|grade)\s*/i,'')}`:'Unassigned')+(student.school?` · ${student.school}`:''):(student.school||student.email)}</Typography>
      {withDetails&&<Typography variant="caption" component="div" color="text.secondary">{student.email}</Typography>}
    </Box>
  </Stack>;
}
function RevisionPanel({ data, onSettings }) {
  const items=[['First Cut','Foundation coverage','first','green'],['Second Cut','Revision coverage','second','purple'],['Third Cut','Final preparation','third','blue']];
  return <Panel title="Overall revision progress" subtitle="Average completion for the selected cohort" action={<Button size="small" variant="outlined" startIcon={<Icon name="target" size={15}/>} onClick={onSettings}>Settings</Button>}>
    <Stack spacing={2.25}>{items.map(([title,desc,key,tone],i)=><Box key={key}>
      <Stack direction="row" alignItems="center" spacing={1.25} sx={{mb:1}}>
        <Box sx={{width:32,height:32,borderRadius:'6px',bgcolor:adminTones[tone].soft,color:adminTones[tone].ink,display:'grid',placeItems:'center',fontWeight:600,flexShrink:0}}>0{i+1}</Box>
        <Box sx={{flex:1,minWidth:0}}><Typography variant="body2" sx={{fontWeight:600}}>{title}</Typography><Typography variant="caption" color="text.secondary">{desc}</Typography></Box>
        <Typography variant="body2" sx={{fontWeight:600,fontVariantNumeric:'tabular-nums'}}>{percent(data.cutAverages?.[key])}</Typography>
      </Stack><Progress label={title} tone={tone} value={data.cutAverages?.[key]}/>
    </Box>)}</Stack>
  </Panel>;
}
function DistributionPanel({ data }) {
  const d=data.distribution||{};
  const values=[['Board Ready',d.ready||0,'green'],['On Track',d.onTrack||0,'blue'],['Needs attention',d.attention||0,'orange']];
  const total=values.reduce((sum,[,n])=>sum+n,0);
  const a=total?values[0][1]/total*100:0,b=total?a+values[1][1]/total*100:0;
  const gradient=total?`conic-gradient(${adminTones.green.bar} 0 ${a}%, ${adminTones.blue.bar} ${a}% ${b}%, ${adminTones.orange.bar} ${b}% 100%)`:'#eef1f6';
  return <Panel title="Performance distribution" subtitle="Current preparation status">
    <Box sx={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:3,minHeight:194}}>
      <Box role="img" aria-label={values.map(([n,v])=>`${n}: ${v}`).join(', ')} sx={{width:156,height:156,borderRadius:'50%',background:gradient,display:'grid',placeItems:'center',flexShrink:0}}>
        <Box sx={{width:116,height:116,borderRadius:'50%',bgcolor:'background.paper',display:'grid',placeContent:'center',textAlign:'center'}}><Typography component="div" sx={{fontWeight:600,fontSize:29,lineHeight:1.2}}>{total}</Typography><Typography variant="caption" color="text.secondary">Students</Typography></Box>
      </Box>
      <Stack spacing={1.75} sx={{flex:'1 1 150px',minWidth:0,maxWidth:250}}>{values.map(([label,n,tone])=><Stack key={label} direction="row" alignItems="center" gap={1}>
        <Box sx={{width:9,height:9,borderRadius:'2px',bgcolor:adminTones[tone].bar,flexShrink:0}}/><Typography variant="body2" sx={{flex:1}}>{label}</Typography><Typography variant="body2" sx={{fontWeight:600,fontVariantNumeric:'tabular-nums'}}>{n}</Typography>
      </Stack>)}</Stack>
    </Box>
  </Panel>;
}
function WeeklyPanel({ rows=[] }) {
  const max=Math.max(1,...rows.flatMap(r=>[r.planned||0,r.completed||0]));
  return <Panel title="Study activity" subtitle="Last 7 days · completed / planned">
    {!rows.length?<Empty>No scheduled activity for this cohort.</Empty>:<>
      <Box sx={{display:'grid',gridTemplateColumns:`repeat(${rows.length},minmax(0,1fr))`,gap:.5,alignItems:'end',minWidth:0}}>
        {rows.map(row=><Box key={row.date} sx={{minWidth:0,textAlign:'center'}}>
          <Stack direction="row" alignItems="flex-end" justifyContent="center" spacing={.5} sx={{height:145,borderBottom:'1px solid',borderColor:'divider',px:.25}} role="img" aria-label={`${row.date}: ${row.completed} completed, ${row.planned} planned`}>
            <Box sx={{width:'36%',maxWidth:25,height:`${(row.planned||0)/max*100}%`,bgcolor:'#c7dafa',borderRadius:'4px 4px 0 0'}}/><Box sx={{width:'36%',maxWidth:25,height:`${(row.completed||0)/max*100}%`,bgcolor:adminTones.blue.ink,borderRadius:'4px 4px 0 0'}}/>
          </Stack>
          <Typography variant="caption" component="div" sx={{mt:1,fontWeight:500}}>{new Date(`${row.date}T12:00:00`).toLocaleDateString('en-IN',{weekday:'short'})}</Typography>
          <Typography variant="caption" component="div" color="text.secondary" sx={{fontVariantNumeric:'tabular-nums'}}>{row.completed}/{row.planned}</Typography>
        </Box>)}
      </Box>
      <Stack direction="row" spacing={2} justifyContent="center" sx={{mt:2}}>{[['Planned','#c7dafa'],['Completed',adminTones.blue.ink]].map(([label,color])=><Stack direction="row" alignItems="center" spacing={.75} key={label}><Box sx={{width:10,height:10,bgcolor:color,borderRadius:'2px'}}/><Typography variant="caption">{label}</Typography></Stack>)}</Stack>
    </>}
  </Panel>;
}
function SubjectPanel({ rows=[] }) {
  return <Panel title="Subject performance" subtitle="Average chapter scores and revision coverage">
    {!rows.length?<Empty>No active subject records.</Empty>:<Stack spacing={1.5} divider={<Divider/>} sx={{maxHeight:290,overflowY:'auto',pr:.5}}>{rows.map(subject=><Box key={subject.slug}>
      <Stack direction="row" justifyContent="space-between" gap={1} alignItems="baseline" sx={{mb:.75}}><Typography variant="body2" sx={{fontWeight:600,overflowWrap:'anywhere'}}>{subject.name}</Typography><Typography variant="caption" sx={{fontWeight:600,whiteSpace:'nowrap'}}>{subject.averageScore==null?'No score':`${percent(subject.averageScore)} avg`}</Typography></Stack>
      <Progress label={`${subject.name} ${subject.averageScore==null?'first cut coverage':'average score'}`} value={subject.averageScore??subject.firstCutPercent}/>
      <Stack direction="row" flexWrap="wrap" gap={1.5} sx={{mt:.75}}>{[['Ready',subject.boardReadiness],['1st',subject.firstCutPercent],['2nd',subject.secondCutPercent],['3rd',subject.thirdCutPercent]].map(([label,value])=><Typography variant="caption" color="text.secondary" key={label}>{label} {percent(value)}</Typography>)}</Stack>
    </Box>)}</Stack>}
  </Panel>;
}
const fields=[['defaultTarget','Chapter target %',90,100],['boardReadyThreshold','Board ready %',85,100],['masteredThreshold','Mastered %',90,100],['goodThreshold','Good %',80,100],['weakThreshold','Weak below %',60,100],['delayWarningDays','Delay warning days',5,undefined]];
function SettingsPanel({ settings, saving, onSave, onClose, error }) {
  return <Panel title="Performance thresholds" subtitle="Global settings for all classes, not only the selected cohort" action={<Button onClick={onClose} disabled={saving}>Close</Button>}>
    <Box component="form" onSubmit={onSave}>
      {error&&<Alert severity="error" sx={{mb:2}}>{error}</Alert>}
      <Box sx={formGrid}>{fields.map(([name,label,fallback,max])=><TextField key={name} name={name} label={label} type="number" required size="small" defaultValue={settings?.[name]??fallback} disabled={saving} slotProps={{htmlInput:{min:0,max,step:1}}}/>)}</Box>
      <Stack direction="row" justifyContent="flex-end" sx={{mt:2}}><Button variant="contained" type="submit" disabled={saving}>{saving?'Saving…':'Save settings'}</Button></Stack>
    </Box>
  </Panel>;
}
function AttentionPanel({ students }) {
  return <Panel title="Students needing attention" subtitle="Prioritized by overdue work and recorded scores">
    {!students.length?<Empty>No students currently flagged.</Empty>:<Stack spacing={1.25} divider={<Divider/>}>{students.map(student=><Box key={student.id} sx={{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto',alignItems:'center',gap:1}}>
      <StudentLink student={student}/><Status status={student.status}/>
      <Stack direction="row" flexWrap="wrap" gap={1.5} sx={{gridColumn:'1 / -1',pl:5.5}}><Typography variant="caption" color="text.secondary">Latest test: {percent(student.latestTest)}</Typography><Typography variant="caption" color={student.overdue?'error.main':'text.secondary'}>{student.overdue} overdue</Typography></Stack>
    </Box>)}</Stack>}
  </Panel>;
}
function ActivityPanel({ rows=[] }) {
  return <Panel title="Recent activity" subtitle="Latest recorded learning actions">
    {!rows.length?<Empty>No recent student activity.</Empty>:<Stack spacing={1.25} divider={<Divider/>}>{rows.slice(0,7).map(row=><Stack direction="row" spacing={1.25} key={row.id} alignItems="flex-start">
      <StudentAvatar name={row.student?.name||'Student'}/><Box sx={{minWidth:0,flex:1}}><Typography variant="body2" sx={{fontWeight:600,overflowWrap:'anywhere'}}>{row.student?.name||'Student'}</Typography><Typography variant="caption" component="div" color="text.secondary">{activityLabel(row.action)}</Typography></Box><Typography variant="caption" color="text.secondary" sx={{flexShrink:0}}>{relativeTime(row.createdAt)}</Typography>
    </Stack>)}</Stack>}
  </Panel>;
}
const columns=['Student','Board readiness','1st Cut','2nd Cut','3rd Cut','Latest test','Today','Overdue','Status'];
function StudentTable({ students, filtered, search, setSearch, filter, setFilter, generatedAt }) {
  const router=useRouter();
  const [page,setPage]=useState(0),[rowsPerPage,setRowsPerPage]=useState(10);
  const safePage=Math.min(page,Math.max(0,Math.ceil(filtered.length/rowsPerPage)-1));
  useEffect(()=>{setPage(safePage);},[safePage]);
  return <Panel title="All student progress" subtitle={`${filtered.length} of ${students.length} students · Updated ${relativeTime(generatedAt)}`}>
    <Stack direction={{xs:'column',sm:'row'}} spacing={1.5} sx={{mb:2}}>
      <TextField size="small" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} placeholder="Search name, email or school" aria-label="Search students" slotProps={{htmlInput:{'aria-label':'Search students'},input:{startAdornment:<InputAdornment position="start"><Icon name="search" size={17}/></InputAdornment>}}} sx={{flex:'1 1 auto',maxWidth:{sm:360}}}/>
      <TextField select label="Student status" size="small" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}} sx={{minWidth:{sm:180}}}>{[['all','All students'],['risk','Needs attention'],['ready','Board ready'],['active','Active this week']].map(([v,label])=><MenuItem value={v} key={v}>{label}</MenuItem>)}</TextField>
    </Stack>
    <TableContainer sx={{border:'1px solid',borderColor:'divider',borderRadius:'6px',maxWidth:'100%',overflowX:'auto'}}>
      <Table size="small" aria-label="Student progress" sx={{minWidth:1000}}><TableHead><TableRow>{columns.map((name,i)=><TableCell key={name} align={i===0||i===8?'left':'right'}>{name}</TableCell>)}</TableRow></TableHead>
        <TableBody>{filtered.slice(safePage*rowsPerPage,(safePage+1)*rowsPerPage).map(student=><TableRow key={student.id} hover sx={{cursor:'pointer','&:focus-within':{bgcolor:'#f7f8fb'}}} onClick={e=>{if(!e.target.closest('a,button,input'))router.push(`/admin/users/${student.id}`);}}>
          <TableCell sx={{minWidth:210}}><StudentLink student={student} withDetails/></TableCell>
          <TableCell align="right" sx={{minWidth:136}}><Typography variant="body2" sx={{fontWeight:600}}>{percent(student.boardReadiness)}</Typography><Progress label={`${student.name} readiness`} value={student.boardReadiness}/><Typography variant="caption" color="text.secondary">{student.weakChapters} weak</Typography></TableCell>
          {[student.firstCutPercent,student.secondCutPercent,student.thirdCutPercent].map((v,i)=><TableCell key={i} align="right">{percent(v)}</TableCell>)}
          <TableCell align="right"><Typography variant="body2" sx={{fontWeight:600}}>{percent(student.latestTest)}</Typography><Typography variant="caption" color="text.secondary">{student.latestTestDate||'No test'}</Typography></TableCell>
          <TableCell align="right"><Typography variant="body2">{student.todayCompleted}/{student.todayPlanned}</Typography><Typography variant="caption" color="text.secondary">{student.todayPlanned?percent(student.todayCompletion):'No tasks'}</Typography></TableCell>
          <TableCell align="right" sx={{color:student.overdue?'error.main':'text.primary',fontWeight:student.overdue?600:400}}>{student.overdue}</TableCell><TableCell><Status status={student.status}/></TableCell>
        </TableRow>)}</TableBody>
      </Table>
      {!filtered.length&&<Empty>{students.length?'No students match your filters.':'No students in this cohort.'}</Empty>}
    </TableContainer>
    <TablePagination component="div" count={filtered.length} page={safePage} onPageChange={(_,p)=>setPage(p)} rowsPerPage={rowsPerPage} onRowsPerPageChange={e=>{setRowsPerPage(Number(e.target.value));setPage(0);}} rowsPerPageOptions={[10,25,50]} sx={{'& .MuiTablePagination-toolbar':{flexWrap:'wrap',justifyContent:'flex-end',gap:.5,px:0},'& .MuiTablePagination-spacer':{display:'none'},'& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows':{m:0},'& .MuiTablePagination-actions':{ml:0}}}/>
  </Panel>;
}
function DashboardContent() {
  const [data,setData]=useState(null),[loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false),[error,setError]=useState('');
  const [search,setSearch]=useState(''),[filter,setFilter]=useState('all'),[gradeFilter,setGradeFilter]=useState('all');
  const [showSettings,setShowSettings]=useState(false),[savingSettings,setSavingSettings]=useState(false),[settingsError,setSettingsError]=useState(''),[exporting,setExporting]=useState(false),[actionError,setActionError]=useState('');
  const loadId=useRef(0);
  const load=useCallback(async (quiet=false)=>{
    const id=++loadId.current;
    if(quiet)setRefreshing(true);else setLoading(true);
    setError('');
    try{const result=await adminApi.dashboard(istDate(),gradeFilter);if(id===loadId.current)setData(result);}
    catch(err){if(id===loadId.current)setError(err?.message||'Could not load the admin dashboard.');}
    finally{if(id===loadId.current){setLoading(false);setRefreshing(false);}}
  },[gradeFilter]);
  useEffect(()=>{
    load();
    const id=setInterval(()=>{if(document.visibilityState==='visible')load(true);},60000);
    return()=>{clearInterval(id);loadId.current++;};
  },[load]);
  const students=data?.students||[];
  const filtered=useMemo(()=>{
    const q=search.trim().toLowerCase();
    return students.filter(s=>(!q||`${s.name} ${s.email} ${s.school}`.toLowerCase().includes(q))&&(filter==='all'||(filter==='risk'&&['At Risk','Needs Attention'].includes(s.status))||(filter==='ready'&&s.status==='Board Ready')||(filter==='active'&&s.lastSeenAt&&Date.now()-new Date(s.lastSeenAt).getTime()<=7*86400000)));
  },[students,search,filter]);
  const attention=useMemo(()=>students.filter(s=>['At Risk','Needs Attention'].includes(s.status)).sort((a,b)=>(b.overdue-a.overdue)||((a.latestTest??101)-(b.latestTest??101))).slice(0,6),[students]);
  function changeGrade(value){if(value===gradeFilter)return;loadId.current++;setData(null);setError('');setLoading(true);setRefreshing(false);setGradeFilter(value);}
  async function exportReport(){setExporting(true);setActionError('');try{await adminApi.downloadStudents({grade:gradeFilter});}catch(err){setActionError(err?.message||'Could not export report.');}finally{setExporting(false);}}
  async function updateSettings(event){
    event.preventDefault();const form=new FormData(event.currentTarget);setSavingSettings(true);setSettingsError('');
    try{await saveSettings(Object.fromEntries(fields.map(([name])=>[name,Number(form.get(name))])));setShowSettings(false);await load(true);}
    catch(err){setSettingsError(err?.message||'Could not save settings.');}finally{setSavingSettings(false);}
  }
  const overview=data?.overview||{};
  const cohort=gradeFilter==='all'?'All active students':gradeFilter==='unassigned'?'Unassigned class · active students':`Class ${gradeFilter} · active students`;
  return <Box sx={{containerType:'inline-size',minWidth:0,width:'100%',color:'text.primary'}}>
    <Stack spacing={1.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1.5} sx={{flexWrap:'wrap',mb:.5}}>
        <Box><Typography component="h1" variant="h1" sx={{m:0}}>Dashboard</Typography><Typography variant="caption" color="text.secondary">{cohort}</Typography></Box>
        <Stack direction="row" alignItems="center" gap={1} sx={{flexWrap:'wrap',maxWidth:'100%'}}>
          <TextField select size="small" label="Class" value={gradeFilter} onChange={e=>changeGrade(e.target.value)} disabled={savingSettings||exporting} sx={{minWidth:140}}><MenuItem value="all">All classes</MenuItem>{Array.from({length:10},(_,i)=><MenuItem key={i} value={String(i+1)}>Class {i+1}</MenuItem>)}<MenuItem value="unassigned">Unassigned</MenuItem></TextField>
          <Button variant="outlined" onClick={()=>load(Boolean(data))} disabled={loading||refreshing} startIcon={<Icon name="activity" size={16}/>}>{refreshing?'Refreshing…':'Refresh'}</Button>
          <Button variant="outlined" disabled={exporting||loading||!data} onClick={exportReport} startIcon={<Icon name="clipboard" size={16}/>}>{exporting?'Exporting…':'Export report'}</Button>
          <Button component={Link} href="/admin/planner" variant="contained" startIcon={<Icon name="calendar" size={16}/>}>Assign work</Button>
        </Stack>
      </Stack>
      {error&&<Alert severity="error" action={<Button size="small" color="inherit" onClick={()=>load(Boolean(data))}>Retry</Button>}>{error}{data?' Last loaded data is shown.':''}</Alert>}
      {actionError&&<Alert severity="error" onClose={()=>setActionError('')}>{actionError}</Alert>}
      {refreshing&&<LinearProgress aria-label="Refreshing dashboard"/>}
      {loading&&!data?<><Box sx={metricGrid}>{Array.from({length:6},(_,i)=><Card key={i} sx={{p:2}}><Skeleton width="70%"/><Skeleton width="45%" height={46}/><Skeleton width="85%"/></Card>)}</Box><Box sx={panelGrid}>{[0,1].map(i=><Card key={i} sx={{p:2}}><Skeleton width="60%"/><Skeleton variant="rounded" height={190}/></Card>)}</Box></>:!data?<Card sx={{p:3}}><Empty>Dashboard data unavailable.</Empty><Button onClick={()=>load()} variant="outlined">Retry</Button></Card>:<>
        <Box sx={metricGrid}>
          <MetricCard icon="user" label="Total students" value={overview.totalStudents||0} helper={`${overview.active7d||0} active in last 7 days`}/>
          <MetricCard icon="target" label="Average readiness" value={overview.totalStudents?percent(overview.averageReadiness):'—'} helper="Board-ready chapter coverage" tone="purple"/>
          <MetricCard icon="trophy" label="Average test score" value={percent(overview.averageTest)} helper="Latest recorded student tests" tone="green"/>
          <MetricCard icon="activity" label="Needs attention" value={overview.atRisk||0} helper="Below performance thresholds" tone="orange"/>
          <MetricCard icon="clipboard" label="Tasks today" value={`${overview.todayCompleted||0}/${overview.todayPlanned||0}`} helper="Completed / planned" tone="cyan"/>
          <MetricCard icon="clock" label="Active today" value={overview.active24h||0} helper="Seen in the last 24 hours" tone="slate"/>
        </Box>
        <Box sx={panelGrid}><RevisionPanel data={data} onSettings={()=>{setSettingsError('');setShowSettings(v=>!v);}}/><DistributionPanel data={data}/></Box>
        {showSettings&&<SettingsPanel settings={data.settings} saving={savingSettings} onSave={updateSettings} onClose={()=>setShowSettings(false)} error={settingsError}/>}
        <Box sx={panelGrid}><WeeklyPanel rows={data.weekly}/><SubjectPanel rows={data.subjects}/></Box>
        <Box sx={panelGrid}><AttentionPanel students={attention}/><ActivityPanel rows={data.recentActivity}/></Box>
        <StudentTable key={gradeFilter} students={students} filtered={filtered} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} generatedAt={data.generatedAt}/>
      </>}
    </Stack>
  </Box>;
}
export default function AdminPage(){return <RequireAuth admin><DashboardContent/></RequireAuth>;}
