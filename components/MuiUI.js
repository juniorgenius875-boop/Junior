"use client";
import Link from 'next/link';
import { Button, ButtonBase, Card, Paper, Box, Table, TableHead, TableBody, TableRow, TableCell, Chip, LinearProgress, Skeleton } from '@mui/material';
import { styled } from '@mui/material/styles';

// The native fields deliberately retain their original DOM, refs, FormData,
// constraints, names and event objects, including date/time and radio fields.
// Theme-based MUI styling avoids another independent control palette.
const fieldStyle=({theme})=>({fontFamily:theme.typography.fontFamily, fontSize:'inherit', color:'var(--crm-text)', borderColor:'var(--crm-border)', borderRadius:'var(--crm-control-radius)', '&:focus-visible':{outline:`2px solid ${theme.palette.primary.main}`,outlineOffset:1}, '&:disabled':{cursor:'not-allowed'}});
export const MuiInput=styled('input')(fieldStyle);
export const MuiSelect=styled('select')(fieldStyle);
export const MuiTextarea=styled('textarea')(fieldStyle);
const classes=(value)=>`${value||''}`;
const isAction=(c)=>/\b(primary-btn|secondary-btn|ghost-btn|text-btn|danger-text|text-link)\b/.test(c);
function actionVariant(c){return c.includes('primary-btn')?'contained':/secondary-btn|ghost-btn/.test(c)?'outlined':'text';}
export function MuiAction({className, type='submit', children,...props}){
 const c=classes(className);
 // Non-action controls (calendar cells, navigation, custom answer options) use
 // ButtonBase so their specific sizing and native button markup survive.
 if(!isAction(c))return <ButtonBase {...props} type={type} className={`mui-native-action ${c}`} disableRipple>{children}</ButtonBase>;
 return <Button {...props} type={type} variant={actionVariant(c)} color={c.includes('danger-text')?'error':'primary'} className={`mui-bridge-action ${c}`} disableElevation disableRipple>{children}</Button>;
}
export function MuiActionLink({className,children,...props}){
 const c=classes(className);
 if(isAction(c))return <Button component={Link} {...props} variant={actionVariant(c)} className={`mui-bridge-action ${c}`} disableElevation disableRipple>{children}</Button>;
 return <ButtonBase component={Link} {...props} className={`mui-native-action ${c}`} disableRipple>{children}</ButtonBase>;
}
export function MuiSurface({component='div',className,children,...props}){
 return <Card component={component} variant="outlined" sx={{overflow:"visible"}} {...props} className={`mui-bridge-card ${classes(className)}`}>{children}</Card>;
}
export function MuiLinkedCard({className,children,...props}){
 return <Card component={Link} variant="outlined" sx={{overflow:"visible"}} {...props} className={`mui-bridge-card ${classes(className)}`}>{children}</Card>;
}
export function MuiShellSurface({component='div',className,children,...props}){
 return <Paper component={component} elevation={0} square {...props} className={`mui-shell-surface ${classes(className)}`}>{children}</Paper>;
}
export function MuiStatus({className,children,...props}){
 return <Chip component="span" size="small" {...props} className={`mui-bridge-chip ${classes(className)}`} label={children}/>;
}
export function MuiProgress({value,max=100,...props}){
 const n=Number(value),den=Number(max);return <LinearProgress {...props} className="mui-learning-progress" variant="determinate" value={Number.isFinite(n)&&den>0?Math.max(0,Math.min(100,n/den*100)):0}/>;
}
export function MuiSkeleton(props){return <Skeleton animation="wave" {...props}/>;}
export const MuiTable=Table;
export const MuiTableHead=TableHead;
export const MuiTableBody=TableBody;
export const MuiTableRow=TableRow;
export function MuiTh(props){return <TableCell component="th" {...props}/>;}
export function MuiTd(props){return <TableCell component="td" {...props}/>;}
export const MuiBox=Box;
