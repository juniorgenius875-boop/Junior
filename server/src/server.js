import express from 'express';
import cors from 'cors';
import { config, release } from './config.js';
import { connectDb } from './db.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import curriculumRoutes from './routes/curriculum.js';
import studyRoutes from './routes/study.js';
import juniorRoutes from './routes/junior.js';
import reportRoutes from './routes/reports.js';
import adminRoutes from './routes/admin.js';
import { predictionModelInfo } from './services/prediction.js';
import mongoose from 'mongoose';
import {errorResponse,studyIndexReady} from './utils/release.js';

await connectDb();
if(release.production){
  try {const indexes=await mongoose.connection.db.collection('study_activities').indexes();if(!studyIndexReady(indexes))throw new Error('Index mismatch');}
  catch {await mongoose.disconnect();throw new Error('Study activity index not ready. Run the Phase 6 migration before starting production.');}
}
const app=express();
app.disable('x-powered-by');
const normalizeOrigin = origin => String(origin || '').trim().replace(/\/+$/, '');
const isLocalDevelopmentOrigin = origin => {
  try {
    const url = new URL(origin);
    return ['localhost', '127.0.0.1'].includes(url.hostname) && ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
};

app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);

    const normalizedOrigin = normalizeOrigin(origin);
    const explicitlyAllowed = config.corsOrigins.includes(normalizedOrigin);
    const localDevelopment = process.env.NODE_ENV !== 'production' && isLocalDevelopmentOrigin(normalizedOrigin);

    if (explicitlyAllowed || localDevelopment) return cb(null, true);

    console.warn('CORS blocked an unapproved origin');
    return cb(Object.assign(new Error('CORS origin not allowed'),{status:403}));
  },
  credentials: true,
  exposedHeaders: ['Content-Disposition'],
}));
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');next();});
app.use(express.json({limit:'2mb'}));
app.use((req,res,next)=>{const start=Date.now();res.on('finish',()=>console.log(`${req.method} ${req.path} ${res.statusCode} ${Date.now()-start}ms`));next();});
app.get('/',(_req,res)=>res.json({message:'BoardTrack + Junior API is running',database:'mongodb',backend:'node',ml:{loaded:true,...predictionModelInfo}}));
app.get('/health',(_req,res)=>{const ready=mongoose.connection.readyState===1;res.status(ready?200:503).json({status:ready?'ok':'unavailable',database:ready?'connected':'disconnected',ml_loaded:true});});
app.use('/api/auth',authRoutes);
app.use('/api/profile',profileRoutes);
app.use('/api/study',studyRoutes);
app.use('/api/curriculum',curriculumRoutes);
app.use('/api/reports',reportRoutes);
app.use('/api/admin',adminRoutes);
app.use('/api',juniorRoutes);
app.use((req,res)=>res.status(404).json({message:'Route not found'}));
app.use((error,_req,res,next)=>{if(res.headersSent)return next(error);const {status,message}=errorResponse(error);if(status>=500)console.error('API error',error?.name||'Error',error?.code||'');res.status(status).json({message});});
app.listen(config.port,()=>console.log(`BoardTrack + Junior API listening on ${config.port}`));
