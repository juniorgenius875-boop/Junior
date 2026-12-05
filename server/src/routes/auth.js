import { release } from '../config.js';
import { isAuthenticationError, createWindowLimiter } from '../utils/release.js';
import { Router } from 'express';
import { User } from '../models/index.js';
import { hashPassword, verifyPassword, tokenPair, verifyJwt } from '../services/auth.js';
import { publicUser } from '../utils/serialize.js';
import { requireAuth } from '../middleware/auth.js';
import { recordActivity } from '../services/activity.js';
import { normalizeClass } from '../utils/validation.js';

const router = Router();
const limitAuth=createWindowLimiter({limit:30,windowMs:15*60*1000});
const limitRefresh=createWindowLimiter({limit:120,windowMs:60*1000});
function limited(limiter){return (req,res,next)=>{const state=limiter(req.ip||'unknown');if(!state.allowed)return res.set('Retry-After',String(state.retryAfter)).status(429).json({message:'Too many requests. Try again later.'});next();};}

router.get('/registration-policy',(_req,res)=>res.json({enabled:release.publicRegistration}));

router.post('/register', limited(limitAuth), async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const name = String(req.body.name || '').trim();
    if(!release.publicRegistration)return res.status(403).json({message:'Public registration is not enabled. Contact your administrator.'});
    const grade = normalizeClass(req.body.grade);
    if (!grade) return res.status(400).json({message:'Select a class from 1 to 10'});
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Valid email is required' });
    if (password.length < 6 || Buffer.byteLength(password,'utf8')>72) return res.status(400).json({ message: 'Password must be at least 6 characters and at most 72 UTF-8 bytes' });
    if (await User.exists({ email })) return res.status(409).json({ message: 'An account with this email already exists' });
    const user = await User.create({ email, password_hash: await hashPassword(password), profile: { name: name || email.split('@')[0], grade: grade || '' } });
    try{await recordActivity(user, 'register', '/login');}catch{console.warn('Registration activity log failed');}
    res.status(201).json({ user: publicUser(user), ...tokenPair(user) });
  } catch (error) { next(error); }
});

router.post('/login', limited(limitAuth), async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user || !(await verifyPassword(String(req.body.password || ''), user.password_hash))) return res.status(401).json({ message: 'Invalid email or password' });
    if (user.is_active === false) return res.status(403).json({ message: 'Account is inactive' });
    user.last_login_at = new Date(); user.last_seen_at = new Date(); await user.save();
    try{await recordActivity(user, 'login', '/login');}catch{console.warn('Login activity log failed');}
    res.json({ user: publicUser(user), ...tokenPair(user) });
  } catch (error) { next(error); }
});

router.post('/refresh', limited(limitRefresh), async (req, res, next) => {
  try {
    const { user } = await verifyJwt(String(req.body.refresh_token || ''), 'refresh');
    res.json(tokenPair(user));
  } catch(error) { if(!isAuthenticationError(error))return next(error);res.status(401).json({ message: 'Invalid or expired refresh token' }); }
});

router.get('/me', requireAuth, async (req, res) => res.json(publicUser(req.user)));
router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    await User.updateOne({_id:req.user._id},{$inc:{token_version:1}});
    res.json({ message: 'Logged out' });
  } catch (error) { next(error); }
});

export default router;
