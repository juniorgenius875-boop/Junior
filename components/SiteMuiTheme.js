"use client";
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { learningMode } from '@/lib/learningDashboard';
import { adminTheme } from '@/components/admin/AdminMuiTheme';

const family='Nunito, "Avenir Next", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
function studentTheme(mode){
 const older=mode==='secondary'||mode==='legacy', primary=mode==='primary';
 const ink=older?'#315492':'#563a99', main=older?'#395da8':'#6545ab', radius=primary?20:older?12:16, control=primary?13:older?9:11;
 return createTheme({
  palette:{primary:{main,dark:ink,contrastText:'#fff'},secondary:{main:'#8752aa'},success:{main:'#176346'},warning:{main:'#80530b'},error:{main:'#a33147'},background:{default:primary?'#fffaf5':older?'#f6f8fc':'#f9f8ff',paper:'#fff'},text:{primary:older?'#34425b':'#3c3453',secondary:older?'#56647a':'#625b76'},divider:older?'#dfe5ef':'#e3ddef'},
  shape:{borderRadius:radius},typography:{fontFamily:family,fontSize:15,h1:{fontSize:primary?30:26,fontWeight:700,lineHeight:1.3},h2:{fontSize:primary?21:19,fontWeight:700},h3:{fontSize:17,fontWeight:700},body1:{fontSize:16,lineHeight:1.55},body2:{fontSize:15,lineHeight:1.55},caption:{fontSize:13},button:{fontWeight:700,textTransform:'none'}},
  components:{
   MuiPaper:{styleOverrides:{root:{backgroundImage:'none'}}},
   MuiCard:{defaultProps:{variant:'outlined'},styleOverrides:{root:{minWidth:0,borderRadius:radius,boxShadow:'0 3px 12px rgba(62,43,104,.045)'}}},
   MuiButton:{defaultProps:{disableElevation:true},styleOverrides:{root:{borderRadius:control,minHeight:44,textTransform:'none'}}},
   MuiOutlinedInput:{styleOverrides:{root:{borderRadius:control,background:'#fff'},input:{'&&&':{border:0,boxShadow:'none',background:'transparent',minHeight:0,padding:'12px',boxSizing:'content-box',width:'100%',color:'inherit'}}}},
   MuiChip:{styleOverrides:{root:{fontSize:13,fontWeight:700,borderRadius:control}}},
   MuiTableCell:{styleOverrides:{root:{padding:'12px',fontSize:14},head:{background:older?'#f6f8fc':'#f9f8ff',fontWeight:700}}}
  }
 });
}
const themes=Object.fromEntries(['entry','primary','middle','secondary','legacy'].map(mode=>[mode,studentTheme(mode)]));
export default function SiteMuiTheme({children}){
 const path=usePathname();const {profile}=useAuth();
 const admin=path==='/admin'||path?.startsWith('/admin/');
 const mode=path==='/login'||path==='/'?'entry':learningMode(profile?.grade);
 return <ThemeProvider theme={admin?adminTheme:themes[mode]||themes.entry}>{children}</ThemeProvider>;
}
