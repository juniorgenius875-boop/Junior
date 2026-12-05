"use client";

import { MuiAction, MuiSurface } from '@/components/MuiUI';
export default function SessionStatus({message,retry}){
 return <MuiSurface component="section" className="release-state" role="alert"><h1>Unable to verify your session</h1><p>{message}</p><MuiAction type="button" className="primary-btn" onClick={retry}>Retry connection</MuiAction></MuiSurface>;
}
