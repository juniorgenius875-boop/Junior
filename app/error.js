"use client";

import { MuiAction, MuiActionLink, MuiSurface } from '@/components/MuiUI';
import Link from 'next/link';
import {useAuth} from '@/components/AuthProvider';
export default function ErrorBoundary({reset}){
 const {profile}=useAuth();
 return <MuiSurface component="section" className="release-state" role="alert"><h1>Something went wrong</h1><p>This page could not be displayed. Try opening it again. Check any recent changes before submitting them again.</p><div className="release-state-actions"><MuiAction className="primary-btn" onClick={reset}>Try again</MuiAction><MuiActionLink className="secondary-btn" href={profile?.role==='admin'?'/admin':'/dashboard'}>Back to overview</MuiActionLink></div></MuiSurface>;
}
