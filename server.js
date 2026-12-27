import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import OpenAI from 'openai';
import 'dotenv/config';

const app=express();
app.use(cors());
const upload=multer({dest:'uploads/',limits:{fileSize:25*1024*1024}});
app.post('/api/transcribe',upload.single('file'),async(req,res)=>{
  if(!process.env.OPENAI_API_KEY)return res.status(503).json({error:'OPENAI_API_KEY is not configured'});
  if(!req.file)return res.status(400).json({error:'No audio file received'});
  try{
    const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const result=await client.audio.transcriptions.create({
      file:fs.createReadStream(req.file.path),
      model:'whisper-1',
      response_format:'verbose_json',
      timestamp_granularities:['word','segment']
    });
    res.json(result);
  }catch(e){res.status(500).json({error:e.message||'Transcription failed'});}
  finally{fs.unlink(req.file.path,()=>{});}
});
app.listen(8787,()=>console.log('Transcription API listening on http://localhost:8787'));