import React, {useEffect, useMemo, useRef, useState} from 'react';

const initial = [
  {id:1, text:'તારી', start:5, end:5.7},
  {id:2, text:'યાદ', start:5.7, end:6.4},
  {id:3, text:'આવે', start:6.4, end:7.2},
  {id:4, text:'છે', start:7.2, end:8}
];
const fmt = n => `${Math.floor(n/60).toString().padStart(2,'0')}:${(n%60).toFixed(2).padStart(5,'0')}`;

export default function App(){
  const [lyrics,setLyrics]=useState(initial), [selected,setSelected]=useState(0);
  const [videoURL,setVideoURL]=useState(''), [audioURL,setAudioURL]=useState('');
  const [fontName,setFontName]=useState('Noto Sans Gujarati'), [fontURL,setFontURL]=useState('');
  const [fontSize,setFontSize]=useState(42), [color,setColor]=useState('#ffd36a');
  const [effect,setEffect]=useState('Glow'), [position,setPosition]=useState('Bottom');
  const [current,setCurrent]=useState(5), [playing,setPlaying]=useState(false);
  const [transcribing,setTranscribing]=useState(false), [status,setStatus]=useState('Ready');
  const videoRef=useRef(null), audioRef=useRef(null), canvasRef=useRef(null), fileVideo=useRef(null), fileAudio=useRef(null);
  const active=lyrics.find(x=>current>=x.start && current<x.end);
  const selectedLyric=lyrics[selected] || lyrics[0];

  useEffect(()=>{ if(fontURL){const f=new FontFace('UserFont',`url(${fontURL})`); f.load().then(x=>document.fonts.add(x)).catch(()=>{});} },[fontURL]);
  useEffect(()=>{let id;if(playing){id=setInterval(()=>setCurrent(v=>{const n=v+.05;if(videoRef.current && videoURL) videoRef.current.currentTime=n;if(audioRef.current && audioURL) audioRef.current.currentTime=n;return n;}),50);}return()=>clearInterval(id)},[playing,videoURL,audioURL]);
  useEffect(()=>{if(videoRef.current && videoURL) videoRef.current.currentTime=current; if(audioRef.current && audioURL) audioRef.current.currentTime=current;},[current]);
  const update=(id,patch)=>setLyrics(old=>old.map(x=>x.id===id?{...x,...patch}:x));
  const addLine=()=>{const last=lyrics[lyrics.length-1];const item={id:Date.now(),text:'નવી લાઇન',start:last?last.end:0,end:(last?last.end:0)+2};setLyrics(x=>[...x,item]);setSelected(lyrics.length)};
  const uploadFont=async e=>{const f=e.target.files?.[0];if(!f)return;const url=URL.createObjectURL(f);setFontURL(url);setFontName(f.name);setStatus('Custom font loaded');};
  const uploadVideo=e=>{const f=e.target.files?.[0];if(f){setVideoURL(URL.createObjectURL(f));setStatus('Video loaded');}};
  const uploadAudio=e=>{const f=e.target.files?.[0];if(f){setAudioURL(URL.createObjectURL(f));setStatus('Audio loaded');}};
  async function transcribe(){
    const f=fileAudio.current?.files?.[0] || fileVideo.current?.files?.[0];
    if(!f){setStatus('Upload an audio or video file first');return;}
    setTranscribing(true);setStatus('Transcribing audio…');
    try{
      const fd=new FormData();fd.append('file',f);
      const r=await fetch('http://localhost:8787/api/transcribe',{method:'POST',body:fd});
      if(!r.ok) throw new Error((await r.json()).error || 'Transcription service unavailable');
      const data=await r.json();
      const lines=(data.text||'').split(/[.!?।\n]+/).map(s=>s.trim()).filter(Boolean);
      let t=0;setLyrics(lines.map((text,i)=>{const start=t;t+=Math.max(1.5,Math.min(4,text.split(/\s+/).length*.45));return{id:Date.now()+i,text,start,end:t};}));
      setSelected(0);setCurrent(0);setStatus('Lyrics transcribed. Adjust each word/line timing manually.');
    }catch(err){setStatus(`${err.message}. Start the backend and add your API key in .env.`);}
    finally{setTranscribing(false);}
  }
  async function exportVideo(){
    const video=videoRef.current, audio=audioRef.current, canvas=canvasRef.current;
    if(!videoURL && !audioURL){setStatus('Upload a video or audio file before exporting');return;}
    const ctx=canvas.getContext('2d');canvas.width=1080;canvas.height=1920;
    const stream=canvas.captureStream(30);
    let audioStream=null;
    try{if(video?.captureStream) audioStream=video.captureStream();else if(audio?.captureStream) audioStream=audio.captureStream();}catch{}
    audioStream?.getAudioTracks().forEach(t=>stream.addTrack(t));
    const mime=MediaRecorder.isTypeSupported('video/mp4;codecs=h264')?'video/mp4':'video/webm';
    const recorder=new MediaRecorder(stream,{mimeType:mime});const chunks=[];
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    recorder.onstop=()=>{const blob=new Blob(chunks,{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`lyric-studio-export.${mime.includes('mp4')?'mp4':'webm'}`;a.click();URL.revokeObjectURL(url);setStatus('Export complete');};
    let t=0;const duration=video?.duration||audio?.duration||Math.max(...lyrics.map(x=>x.end),10);
    if(video)video.currentTime=0;if(audio)audio.currentTime=0;
    recorder.start();
    const draw=()=>{ctx.fillStyle='#171421';ctx.fillRect(0,0,1080,1920);if(videoURL&&video?.readyState>=2){const scale=Math.max(1080/video.videoWidth,1920/video.videoHeight);const w=video.videoWidth*scale,h=video.videoHeight*scale;ctx.drawImage(video,(1080-w)/2,(1920-h)/2,w,h);}
      const line=lyrics.find(x=>t>=x.start&&t<x.end);if(line){ctx.textAlign='center';ctx.fillStyle=color;ctx.font=`bold ${fontSize*1.5}px ${fontURL?'UserFont':fontName}, sans-serif`;ctx.shadowColor=effect==='Glow'||effect==='Neon'?color:'#000';ctx.shadowBlur=effect==='Glow'||effect==='Neon'?24:effect==='Shadow'?12:0;ctx.strokeStyle='#111';ctx.lineWidth=3;if(effect==='Outline')ctx.strokeText(line.text,540,position==='Center'?960:1600);else ctx.fillText(line.text,540,position==='Center'?960:1600);ctx.shadowBlur=0;}
      t+=1/30;if(t<duration&&recorder.state==='recording')requestAnimationFrame(draw);else if(recorder.state==='recording')recorder.stop();};
    if(audioURL&&audio)await audio.play().catch(()=>{});if(videoURL&&video)await video.play().catch(()=>{});draw();setStatus('Rendering video… keep this tab open');
  }
  const applyPhoto=()=>setStatus('Photo reference received: use it as a visual guide; exact font extraction requires a matching font file or a font-generation service.');
  return <main className="app">
    <header><div className="brand"><span className="logo">♪</span><div><b>LYRIC STUDIO AI</b><small>Make every word move with music</small></div></div><span className="pill">BETA · V1.0</span></header>
    <section className="hero"><div><p className="eyebrow">AI POWERED VIDEO EDITOR</p><h1>Your song.<br/><em>Your typography.</em></h1><p className="sub">Create synchronized lyric videos in Gujarati, Hindi and English.</p></div></section>
    <div className="workspace">
      <section className="preview panel">
        <div className="panelhead"><h2>Preview</h2><span className="pill">9:16 REELS</span></div>
        <div className="stage">
          {videoURL?<video ref={videoRef} src={videoURL} muted={false} onTimeUpdate={e=>setCurrent(e.target.currentTime)} />:<div className="empty"><span>♫</span><b>Upload a video to preview</b><small>Or add an audio track and create a lyric visual</small></div>}
          <div className={`lyric-overlay ${position.toLowerCase()}`} style={{color,fontSize:`${fontSize/2}px`,fontFamily:fontURL?'UserFont':fontName, textShadow:effect==='Glow'||effect==='Neon'?`0 0 14px ${color}`:effect==='Shadow'?'2px 3px 5px #000':'none',WebkitTextStroke:effect==='Outline'?'1px #111':'0'}}>{active?.text||'Your lyrics appear here'}</div>
        </div>
        <div className="transport"><button onClick={()=>{setPlaying(false);setCurrent(0)}}>↺</button><button className="play" onClick={()=>{setPlaying(!playing);if(videoRef.current){playing?videoRef.current.pause():videoRef.current.play().catch(()=>{});}if(audioRef.current){playing?audioRef.current.pause():audioRef.current.play().catch(()=>{});}}}>{playing?'Ⅱ':'▶'}</button><b>{fmt(current)}</b><input type="range" min="0" max="180" step=".05" value={current} onChange={e=>setCurrent(+e.target.value)}/></div>
      </section>
      <section className="panel assets">
        <div className="panelhead"><h2>Media & AI</h2><span className="status">{status}</span></div>
        <div className="uploadgrid">
          <label className="upload"><strong>＋ Video</strong><small>MP4, MOV, WebM</small><input ref={fileVideo} type="file" accept="video/*" onChange={uploadVideo}/></label>
          <label className="upload"><strong>＋ Song</strong><small>MP3, WAV, M4A</small><input ref={fileAudio} type="file" accept="audio/*" onChange={uploadAudio}/></label>
        </div>
        {audioURL&&<audio ref={audioRef} src={audioURL} onTimeUpdate={e=>setCurrent(e.target.currentTime)} controls/>}
        <button className="primary full" onClick={transcribe} disabled={transcribing}>{transcribing?'Transcribing…':'✦ Generate Lyrics with AI'}</button>
        <p className="hint">AI transcription needs the local backend and an OpenAI API key. Generated timestamps are starting estimates; fine-tune them below.</p>
      </section>
    </div>
    <section className="panel timeline">
      <div className="panelhead"><div><h2>Lyrics Timeline</h2><small>Choose a line, then adjust its timing.</small></div><button onClick={addLine}>＋ Add lyric line</button></div>
      <div className="trackhead"><span>TEXT</span><span>TIMELINE · SECONDS</span></div>
      {lyrics.map((line,i)=><div className={`track ${selected===i?'chosen':''}`} key={line.id} onClick={()=>setSelected(i)}>
        <input className="lyricinput" value={line.text} onChange={e=>update(line.id,{text:e.target.value})}/>
        <div className="trackbar"><div className="bar" style={{left:`${line.start/30*100}%`,width:`${Math.max(1,(line.end-line.start)/30*100)}%`}}>{line.text}</div></div>
        <button className="delete" onClick={e=>{e.stopPropagation();setLyrics(x=>x.filter(v=>v.id!==line.id));setSelected(0)}}>×</button>
      </div>)}
      {selectedLyric&&<div className="timing"><div><label>Selected lyric</label><b>{selectedLyric.text}</b></div><div><label>Start · {selectedLyric.start.toFixed(2)}s</label><input type="range" min="0" max="180" step=".05" value={selectedLyric.start} onChange={e=>update(selectedLyric.id,{start:Math.min(+e.target.value,selectedLyric.end-.05)})}/></div><div><label>End · {selectedLyric.end.toFixed(2)}s</label><input type="range" min=".05" max="180" step=".05" value={selectedLyric.end} onChange={e=>update(selectedLyric.id,{end:Math.max(+e.target.value,selectedLyric.start+.05)})}/></div></div>}
    </section>
    <section className="panel fontstudio">
      <div className="panelhead"><div><h2>Font Studio</h2><small>Personalize every lyric.</small></div><span className="pill">CUSTOM FONTS</span></div>
      <div className="fontgrid">
        <label className="upload"><strong>＋ Upload font file</strong><small>TTF / OTF / WOFF2</small><input type="file" accept=".ttf,.otf,.woff,.woff2" onChange={uploadFont}/></label>
        <label className="upload"><strong>＋ Font reference photo</strong><small>PNG / JPG · visual matching</small><input type="file" accept="image/*" onChange={applyPhoto}/></label>
      </div>
      <div className="controls">
        <label>Font family<input value={fontName} onChange={e=>setFontName(e.target.value)} placeholder="Font family name"/></label>
        <label>Font size · {fontSize}px<input type="range" min="18" max="100" value={fontSize} onChange={e=>setFontSize(+e.target.value)}/></label>
        <label>Text colour<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
        <label>Effect<select value={effect} onChange={e=>setEffect(e.target.value)}>{['Glow','Neon','Shadow','Outline','3D','Gradient'].map(x=><option>{x}</option>)}</select></label>
        <label>Position<select value={position} onChange={e=>setPosition(e.target.value)}><option>Bottom</option><option>Center</option><option>Top</option></select></label>
      </div>
      <p className="hint">Upload a real font file for exact typography. A photo can guide visual-style matching, but a picture alone cannot reliably recreate the original font glyphs.</p>
    </section>
    <section className="exportbar"><div><b>Ready to create?</b><small>Export uses browser MediaRecorder. MP4 availability depends on browser support; otherwise it exports WebM.</small></div><button className="primary" onClick={exportVideo}>Export video ↗</button></section>
    <canvas ref={canvasRef} className="hidden"/>
    <footer>LYRIC STUDIO AI · Built for creators · Save your project files locally</footer>
  </main>;
}