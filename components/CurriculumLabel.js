import Icon from '@/components/Icons';
import { curriculumLabel, isBookGroup } from '@/lib/uiLabels';

export default function CurriculumLabel({value, fallback='—'}) {
  const label=curriculumLabel(value);
  return label ? <span style={{display:'inline-flex',alignItems:'center',gap:5,maxWidth:'100%'}}>{isBookGroup(value)&&<Icon name="book" size={15}/>}<span>{label}</span></span> : fallback;
}
