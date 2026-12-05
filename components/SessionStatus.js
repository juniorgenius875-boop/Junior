"use client";
export default function SessionStatus({message,retry}){
 return <section className="release-state" role="alert"><h1>Unable to verify your session</h1><p>{message}</p><button type="button" className="primary-btn" onClick={retry}>Retry connection</button></section>;
}
