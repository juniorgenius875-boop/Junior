import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { TestResult } from '../models/index.js';
import { recordActivity } from '../services/activity.js';
import { normalizeClass } from '../utils/validation.js';
import { marksPercent, mean } from '../utils/reporting.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => res.json(req.user.profile || {}));
router.put('/', async (req, res, next) => {
  try {
    const allowed = ['name','grade','school','favorite_subject','dream_job','hobbies'];
    const profile = { ...(req.user.profile?.toObject?.() || req.user.profile || {}) };
    for (const key of allowed) if (req.body[key] !== undefined) {
      if(key==='grade'){const grade=normalizeClass(req.body.grade);if(!grade&&String(req.body.grade??'')!==String(profile.grade??''))return res.status(400).json({message:'Select a class from 1 to 10'});profile.grade=grade||profile.grade||'';}
      else profile[key] = String(req.body[key] ?? '');
    }
    const oldGrade=normalizeClass(req.user.profile?.grade),newGrade=normalizeClass(profile.grade);
    if(req.user.role==='student'&&newGrade&&oldGrade!==newGrade)req.user.classHistory.push({from:oldGrade||'',to:newGrade,changedAt:new Date()});
    req.user.profile = profile;
    await req.user.save();
    await recordActivity(req.user, 'profile_updated', '/profile');
    res.json(profile);
  } catch (error) { next(error); }
});
router.get('/stats', async (req, res, next) => {
  try {
    const grade=normalizeClass(req.user.profile?.grade);
    const tests = grade?await TestResult.find({ user_id: req.user._id, grade,server_verified:true }).select('score total_marks').lean():[];
    const p = tests.map(x=>marksPercent(x.score,x.total_marks)).filter(x=>x!==null);
    res.json({ totalTests:p.length,bestScore:p.length?Math.max(...p):null,averageScore:mean(p),level:Math.floor(p.length/2)+1 });
  } catch (error) { next(error); }
});
export default router;
