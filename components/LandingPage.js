'use client';

import Link from 'next/link';
import { Alert, Box, Button, Card, CardContent, Chip, Container, Stack, Typography } from '@mui/material';
import { useAuth } from '@/components/AuthProvider';
import Icon from '@/components/Icons';
import styles from './LandingPage.module.css';

const features = [
  {icon:'calendar', tone:'lavender', title:'Make a study plan', description:'Organise your topics and daily activities in one easy-to-use planner.'},
  {icon:'book', tone:'mint', title:'Explore your subjects', description:'Find the subjects and chapters available for your class and track what you learn.'},
  {icon:'clipboard', tone:'peach', title:'Practise at your level', description:'Try short assessments, review your answers and record your mock test results.'},
  {icon:'chart', tone:'sky', title:'See your progress', description:'Understand your recorded scores, skills and the topics that need more practice.'},
  {icon:'chat', tone:'rose', title:'Ask your learning tutor', description:'Get class-aware explanations and examples when learning support is available.'},
  {icon:'target', tone:'sun', title:'Build better habits', description:'Follow suggested study activities, revise regularly and celebrate your own progress.'},
];
const levels = [
  {range:'Classes 1–5', title:'Discover & explore', icon:'sprout', tone:'mint', text:'Simple activities, friendly subject cards and short practice quizzes.'},
  {range:'Classes 6–8', title:'Understand & practise', icon:'book', tone:'sky', text:'Concept practice, learning skills and a structured study routine.'},
  {range:'Classes 9–10', title:'Prepare & improve', icon:'target', tone:'lavender', text:'Revision stages, mock tests and focused preparation for school exams.'},
];
const steps = [
  {title:'Choose your class', text:'Create your student account and select your class.',icon:'school'},
  {title:'Learn a little every day', text:'Open a subject, plan your study time and try a practice activity.',icon:'book'},
  {title:'Review your progress', text:'Check your recorded learning results and choose what to work on next.',icon:'chart'},
];
function Brand(){return <Link href="/" className={styles.brand} aria-label="Junior Genius home"><span className={styles.brandMark}><Icon name="junior" size={29}/></span><span>Junior Genius<small>Learn. Practise. Grow.</small></span></Link>;}
function Illustration(){return <svg viewBox="0 0 580 420" className={styles.art} role="img" aria-label="Illustration of an open learning book surrounded by maths, science and language cards">
  <rect x="16" y="16" width="548" height="388" rx="38" fill="#eee7ff"/>
  <circle cx="305" cy="205" r="155" fill="#f7f3ff"/>
  <circle cx="305" cy="205" r="120" fill="none" stroke="#d9c9f4" strokeDasharray="6 9" strokeWidth="2"/>
  <path d="M112 316c88 46 256 58 370-6" fill="none" stroke="#d9c9f4" strokeWidth="3" strokeLinecap="round"/>
  <g transform="translate(90 78) rotate(-10 51 51)"><rect width="102" height="102" rx="25" fill="#fff1ce" stroke="#ebdba9"/><path d="M29 34h44M51 22v24M29 69h44M33 83h36" stroke="#946019" strokeWidth="4" strokeLinecap="round"/></g>
  <g transform="translate(407 62) rotate(9 50 50)"><rect width="103" height="103" rx="25" fill="#e1f6ec" stroke="#b8e1ce"/><g stroke="#176346" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M43 21h17M47 21v25L29 76q-4 9 7 9h31q11 0 7-9L56 46V21M36 65h31"/><circle cx="44" cy="74" r="2"/><circle cx="59" cy="70" r="2"/></g></g>
  <g transform="translate(51 233) rotate(-7 49 49)"><rect width="98" height="98" rx="24" fill="#e5f5fc" stroke="#c1deee"/><path d="M22 22h54v42H50L35 78V64H22z" fill="none" stroke="#275e89" strokeWidth="3.5" strokeLinejoin="round"/><path d="M34 36h30M34 47h20" stroke="#275e89" strokeWidth="3.5" strokeLinecap="round"/></g>
  <g transform="translate(421 251) rotate(12 49 49)"><rect width="98" height="98" rx="24" fill="#fce7f1" stroke="#efd0e1"/><path d="M22 75h55M29 68V51M47 68V34M65 68V22" stroke="#9c416f" strokeWidth="6" strokeLinecap="round"/></g>
  <g transform="translate(171 138)"><path d="M4 28Q67 3 122 41Q177 3 241 28V170Q177 149 122 181Q67 149 4 170Z" fill="#6545ab"/><path d="M16 15Q76-4 122 32Q169-4 229 15V154Q169 139 122 168Q76 139 16 154Z" fill="white" stroke="#d9c9f4" strokeWidth="2"/><path d="M122 32v136" stroke="#c5b2eb" strokeWidth="3"/><path d="M35 41q40-7 66 12M35 59q40-7 66 12M35 77q40-7 66 12M35 95q40-7 66 12" fill="none" stroke="#d5c7ee" strokeWidth="5" strokeLinecap="round"/><rect x="145" y="46" width="63" height="55" rx="10" fill="#e1f6ec"/><path d="m155 87 15-16 13 10 13-21" fill="none" stroke="#176346" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><path d="M145 116h63M145 132h42" stroke="#d5c7ee" strokeWidth="5" strokeLinecap="round"/></g>
  <g fill="none" stroke="#946019" strokeWidth="3" strokeLinecap="round"><path d="M286 51v22M275 62h22M376 337v18M367 346h18"/></g><g fill="#6545ab"><circle cx="213" cy="95" r="4"/><circle cx="392" cy="183" r="5"/><circle cx="184" cy="348" r="4"/></g>
</svg>;}
export default function LandingPage(){
  const {user,profile,error,refresh}=useAuth();
  const signedIn=Boolean(user&&profile);
  const workspace=profile?.role==='admin'?'/admin':'/dashboard';
  const startHref=signedIn?workspace:'/login?mode=register';
  const startText=signedIn?'Open my workspace':'Start learning';
  return <Box className={styles.site} data-learning-theme="entry">
    <a href="#landing-main" className={styles.skip}>Skip to content</a>
    <Box component="header" className={styles.header}>
      <Container maxWidth="lg" className={styles.headerInner}><Brand/><Box component="nav" aria-label="Main navigation" className={styles.nav}><a href="#features">Features</a><a href="#classes">Classes</a><a href="#how-it-works">How it works</a></Box>
        <Stack direction="row" spacing={1} className={styles.headerActions}>{signedIn?<Button component={Link} href={workspace} variant="contained">My workspace</Button>:<><Button component={Link} href="/login" variant="text">Sign in</Button><Button component={Link} href="/login?mode=register" variant="contained" className={styles.headerRegister}>Create account</Button></>}</Stack>
      </Container>
    </Box>
    <Container component="main" id="landing-main" maxWidth="lg" className={styles.main}>
      {error&&<Alert severity="warning" action={<Button onClick={refresh} color="inherit">Retry</Button>}>We couldn't check your existing session. You can still explore Junior Genius.</Alert>}
      <Box component="section" className={styles.hero} aria-labelledby="hero-title">
        <Box className={styles.heroCopy}><Chip icon={<Icon name="school" size={18}/>} label="For learners in Classes 1–10" className={styles.heroBadge}/><Typography component="h1" id="hero-title" className={styles.heroTitle}>Small steps.<span>Big discoveries.</span></Typography><Typography component="p" className={styles.heroText}>A friendly place to learn, practise and grow. Plan your studies, explore school subjects and see your learning progress — all in one workspace.</Typography><Stack direction={{xs:'column',sm:'row'}} spacing={1.5} className={styles.heroActions}><Button component={Link} href={startHref} variant="contained" endIcon={<Icon name="arrow"/>}>{startText}</Button><Button href="#features" variant="outlined">Explore features</Button></Stack><Box className={styles.heroNote}><Icon name="book" size={17}/><span>Learn at your own pace, one topic at a time.</span></Box></Box>
        <Box className={styles.heroVisual}><Illustration/></Box>
      </Box>
      <Box component="section" id="features" className={styles.section} aria-labelledby="features-title"><Box className={styles.sectionHeading}><Typography component="h2" id="features-title">Everything you need to keep learning</Typography><Typography component="p">Discover the tools that help you organise, practise and understand your schoolwork.</Typography></Box><Box className={styles.featureGrid}>{features.map(f=><Card variant="outlined" key={f.title} className={styles.featureCard} data-tone={f.tone}><CardContent className={styles.cardContent}><span className={styles.iconTile}><Icon name={f.icon} size={28}/></span><Typography component="h3">{f.title}</Typography><Typography component="p">{f.description}</Typography></CardContent></Card>)}</Box></Box>
      <Box component="section" id="classes" className={styles.section} aria-labelledby="classes-title"><Box className={styles.sectionHeading}><Typography component="h2" id="classes-title">A learning space for every stage</Typography><Typography component="p">Your workspace adapts to your class, with subjects managed by your school or administrator.</Typography></Box><Box className={styles.levelGrid}>{levels.map(l=><Card key={l.range} className={styles.levelCard} data-tone={l.tone}><CardContent className={styles.cardContent}><span className={styles.iconTile}><Icon name={l.icon} size={28}/></span><Typography className={styles.levelLabel}>{l.range}</Typography><Typography component="h3">{l.title}</Typography><Typography component="p">{l.text}</Typography></CardContent></Card>)}</Box></Box>
      <Box component="section" id="how-it-works" className={styles.section} aria-labelledby="steps-title"><Box className={styles.sectionHeading}><Typography component="h2" id="steps-title">Your learning journey starts here</Typography></Box><Box className={styles.stepsGrid}>{steps.map((step,i)=><Box key={step.title} className={styles.step}><span className={styles.stepNumber}>{String(i+1).padStart(2,'0')}</span><Icon name={step.icon} size={30}/><Typography component="h3">{step.title}</Typography><Typography component="p">{step.text}</Typography></Box>)}</Box></Box>
      <Card className={styles.cta}><CardContent className={styles.ctaContent}><Box><Typography component="h2">Ready for your next discovery?</Typography><Typography component="p">Take your next step with Junior Genius.</Typography></Box><Button component={Link} href={startHref} variant="contained" endIcon={<Icon name="arrow"/>}>{startText}</Button></CardContent></Card>
    </Container>
    <Box component="footer" className={styles.footer}><Container maxWidth="lg" className={styles.footerInner}><Brand/><span>Classes 1–10 · Learning at your own pace</span><Button component={Link} href={signedIn?workspace:'/login'}>{signedIn?'My workspace':'Sign in'}</Button></Container></Box>
  </Box>;
}
