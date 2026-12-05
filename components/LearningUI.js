import { MuiAction, MuiLinkedCard, MuiProgress, MuiStatus, MuiSurface } from '@/components/MuiUI';
import Link from 'next/link';
import Icon from '@/components/Icons';
import { CardSkeleton } from '@/components/LoadingUI';
import { pct, statusTone } from '@/lib/format';
import { learningStatus, stageLabels } from '@/lib/learningDashboard';
export function LearningState({ready,error,retry}) {
  if(error)return <div className="learning-notice" role="alert"><span>{ready?'Refresh failed. Showing previously loaded information.':error}</span><MuiAction type="button" className="secondary-btn" onClick={retry}>Retry</MuiAction></div>;
  if(!ready)return <div className="learning-grid" role="status" aria-label="Loading learning data"><CardSkeleton/><CardSkeleton/><CardSkeleton/><CardSkeleton/></div>;
  return null;
}
export function LearningPanel({title,action,children}) {return <MuiSurface component="section" className="learning-panel"><header className="learning-panel-head"><h2>{title}</h2>{action}</header>{children}</MuiSurface>;}
export function LearningMetric({label,value,detail}) {return <MuiSurface className="learning-metric"><span>{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</MuiSurface>;}
export function LearningProgress({label,value}) {const safe=Number.isFinite(value)?Math.min(100,Math.max(0,value)):null;return <div className="learning-progress"><div><span>{label}</span><strong>{pct(safe)}</strong></div>{safe!==null&&<MuiProgress aria-label={label} value={safe} max={100}/>}</div>;}
function subjectAppearance(subject) {
  const name = String(subject.name || '').toLowerCase();
  if (/math|arithmetic|algebra/.test(name)) return {tone:'lavender',icon:'calculator'};
  if (/environment|evs/.test(name)) return {tone:'mint',icon:'sprout'};
  if (/science|biology|physics|chemistry/.test(name)) return {tone:'mint',icon:'flask'};
  if (/english|hindi|marathi|language|reading/.test(name)) return {tone:'sky',icon:'words'};
  if (/social|history|geography|civics/.test(name)) return {tone:'peach',icon:'globe'};
  const tones=['lavender','mint','sky','peach','sun','rose'];
  const key=String(subject.slug || subject.name || '');
  return {tone:tones[Array.from(key).reduce((n,c)=>n+c.charCodeAt(0),0)%tones.length],icon:'book'};
}
export function LearningSubjectCard({row,mode}) {const primary=mode==='primary',labels=stageLabels(mode), appearance=subjectAppearance(row.subject);return <MuiLinkedCard href={`/subjects/${encodeURIComponent(row.subject.slug)}`} className="learning-subject" data-tone={appearance.tone}><div className="learning-subject-top"><span className="student-subject-icon"><Icon name={appearance.icon} size={23}/></span><span>{row.trackedAreas} {row.trackedAreas===1?'chapter':'chapters'}</span>{!primary&&<MuiStatus className={`pill ${statusTone(row.currentStatus)}`}>{learningStatus(row.currentStatus,mode)}</MuiStatus>}</div><h3>{row.subject.name}</h3><LearningProgress label={primary?'Topics learned':labels[0]} value={row.trackedAreas?row.firstCutPercent:null}/>{!primary&&<><LearningProgress label={labels[1]} value={row.trackedAreas?row.secondCutPercent:null}/><LearningProgress label={labels[2]} value={row.trackedAreas?row.thirdCutPercent:null}/></>}<div className="learning-subject-footer"><span>{primary?'Start learning':`Latest chapter average: ${row.scoredAreas?pct(row.avgLatest):'—'}`}</span><Icon name="arrow" size={16}/></div></MuiLinkedCard>;}
