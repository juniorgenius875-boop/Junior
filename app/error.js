"use client";
import Link from 'next/link';
import {useAuth} from '@/components/AuthProvider';
export default function ErrorBoundary({reset}){
 const {profile}=useAuth();
 return <section className="release-state" role="alert"><h1>Something went wrong</h1><p>This page could not be displayed. Try opening it again. Check any recent changes before submitting them again.</p><div className="release-state-actions"><button className="primary-btn" onClick={reset}>Try again</button><Link className="secondary-btn" href={profile?.role==='admin'?'/admin':'/dashboard'}>Back to overview</Link></div></section>;
}
