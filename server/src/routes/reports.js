import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { individualReport } from '../services/reporting.js';
import { studentPdf } from '../services/pdf.js';
const router=Router();router.use(requireAuth);router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
export const buildStudentReport=individualReport;
router.get('/me',async(req,res,next)=>{try{res.json(await individualReport(req.user,req.query));}catch(e){next(e);}});
router.get('/me.pdf',async(req,res,next)=>{try{const data=await individualReport(req.user,req.query);const pdf=await studentPdf(data);res.setHeader('Content-Type','application/pdf');res.setHeader('Content-Disposition','attachment; filename="student-learning-report.pdf"');res.send(pdf);}catch(e){next(e);}});
export default router;
