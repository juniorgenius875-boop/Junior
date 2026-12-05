"use client";

import { Box, Card, CardContent, LinearProgress, Stack, Typography, Chip } from '@mui/material';
import Icon from '@/components/Icons';
import { adminTones } from './AdminMuiTheme';

export const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
export const percent = value => value == null || value === '' || !Number.isFinite(Number(value)) ? '—' : `${Math.round(Number(value))}%`;
export const metricGrid = { display: 'grid', gap: 1.5, gridTemplateColumns: 'minmax(0,1fr)', '@container (min-width: 420px)': { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }, '@container (min-width: 740px)': { gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }, '@container (min-width: 1500px)': { gridTemplateColumns: 'repeat(6,minmax(0,1fr))' } };
export const panelGrid = { display: 'grid', gap: 1.5, gridTemplateColumns: 'minmax(0,1fr)', alignItems: 'stretch', '@container (min-width: 800px)': { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' } };
export const formGrid = { display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0,1fr)', '@container (min-width: 420px)': { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }, '@container (min-width: 740px)': { gridTemplateColumns: 'repeat(3,minmax(0,1fr))' } };
export function MetricCard({ icon, label, value, helper, tone = 'blue' }) {
  const color = adminTones[tone];
  return <Card component="article" sx={{height:'100%'}}><CardContent sx={{p:2,'&:last-child':{pb:2},height:'100%',display:'flex',flexDirection:'column',gap:1}}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
      <Typography variant="body2" color="text.secondary" sx={{fontWeight:500}}>{label}</Typography>
      <Box sx={{width:32,height:32,flexShrink:0,borderRadius:'6px',bgcolor:color.soft,color:color.ink,display:'grid',placeItems:'center'}}><Icon name={icon} size={17}/></Box>
    </Stack>
    <Typography component="div" sx={{fontSize:28,fontWeight:600,lineHeight:1.15,fontVariantNumeric:'tabular-nums',color:'#111827'}}>{value}</Typography>
    <Typography variant="caption" color="text.secondary" sx={{mt:'auto'}}>{helper}</Typography>
  </CardContent></Card>;
}
export function Panel({ title, subtitle, action, children, sx = {} }) {
  return <Card component="section" sx={{display:'flex',flexDirection:'column',...sx}}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1.5} sx={{px:2,py:1.5,borderBottom:'1px solid',borderColor:'divider',flexWrap:'wrap'}}>
      <Box sx={{minWidth:0,flex:'1 1 180px'}}><Typography variant="h2" component="h2" sx={{m:0}}>{title}</Typography>{subtitle&&<Typography variant="caption" component="div" color="text.secondary" sx={{mt:.5}}>{subtitle}</Typography>}</Box>
      {action&&<Box sx={{maxWidth:'100%'}}>{action}</Box>}
    </Stack>
    <Box sx={{p:2,minWidth:0,flex:1}}>{children}</Box>
  </Card>;
}
export function Progress({ value, label, tone='blue' }) {
  return value == null ? <Box sx={{height:7,bgcolor:'#eef1f6',borderRadius:2}} aria-label={`${label}: no recorded value`}/> : <LinearProgress aria-label={label} variant="determinate" value={clamp(value)} sx={{height:7,borderRadius:2,bgcolor:'#eef1f6','& .MuiLinearProgress-bar':{bgcolor:adminTones[tone].bar,borderRadius:2}}}/>;
}
export function Status({ status }) {
  const tone = status==='Board Ready'?'green':status==='On Track'?'blue':status==='Needs Attention'?'orange':status==='At Risk'?'red':'slate';
  return <Chip size="small" label={status||'Unknown'} sx={{bgcolor:adminTones[tone].soft,color:adminTones[tone].ink,maxWidth:'100%'}}/>;
}
export function Empty({ children }) { return <Typography variant="body2" color="text.secondary" sx={{py:3,textAlign:'center'}}>{children}</Typography>; }
