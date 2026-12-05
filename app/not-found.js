import { MuiActionLink, MuiSurface } from '@/components/MuiUI';
import Link from 'next/link';
export default function NotFound(){return <MuiSurface component="section" className="release-state"><h1>Page not found</h1><p>This page may have moved or is no longer available.</p><MuiActionLink className="primary-btn" href="/">Go to home page</MuiActionLink></MuiSurface>;}
