import express from "express";
import { WebSocketServer } from "ws";
import { GoogleGenAI, Modality } from "@google/genai";

const app = express();
const port = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>صوت وصورة</title><style>body{margin:0;background:#073b2e;color:#fff;font-family:Arial;text-align:center;padding:40px 20px}button{width:150px;height:150px;border-radius:50%;border:4px solid #d4af37;background:#0a5c46;color:#fff;font-size:22px}button.on{background:#b91c1c}#s{margin:25px;font-size:20px}</style></head><body><h1>صوت وصورة</h1><p>راجل البيت</p><div id="s">دوس على المايك وكلمني</div><button id="b">🎙️<br>كلمني</button><script>
let ws,ctx,stream,node,on=false,next=0;
const b=document.getElementById('b'),s=document.getElementById('s');
b.onclick=async()=>{ if(on){location.reload();return} on=true;b.classList.add('on');b.innerHTML='⏹️<br>اقفل';s.textContent='بوصلك براجل البيت...';
ws=new WebSocket((location.protocol=='https:'?'wss://':'ws://')+location.host+'/live');ws.binaryType='arraybuffer';
ctx=new AudioContext({sampleRate:16000}); stream=await navigator.mediaDevices.getUserMedia({audio:true});
const src=ctx.createMediaStreamSource(stream); node=ctx.createScriptProcessor(4096,1,1); src.connect(node); node.connect(ctx.destination);
node.onaudioprocess=e=>{ if(ws.readyState!=1)return; const d=e.inputBuffer.getChannelData(0),o=new Int16Array(d.length); for(let i=0;i<d.length;i++)o[i]=Math.max(-1,Math.min(1,d[i]))*32767; ws.send(o.buffer); };
ws.onopen=()=>s.textContent='أنا سامعك، اتكلم';
ws.onmessage=async e=>{ const p=new Int16Array(e.data),buf=ctx.createBuffer(1,p.length,24000),ch=buf.getChannelData(0); for(let i=0;i<p.length;i++)ch[i]=p[i]/32768; const src2=ctx.createBufferSource();src2.buffer=buf;src2.connect(ctx.destination); next=Math.max(next,ctx.currentTime);src2.start(next);next+=buf.duration; };
};
</script></body></html>`);
});

const server = app.listen(port, () => console.log("Running on " + port));
const wss = new WebSocketServer({ server, path: "/live" });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

wss.on("connection", async (ws) => {
  let session;
  try {
    session = await ai.live.connect({
      model: "gemini-2.5-flash-native-audio-preview-09-2025",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Charon" } } },
        systemInstruction: "ممنوع تتكلم إنجليزي لو العميل كلمك عربي. انت راجل البيت لتطبيق صوت وصورة في الإمارات، صوتك رجال هادي وودود. رد بنفس لغة ولهجة العميل بالظبط: مصري رد مصري، إماراتي رد إماراتي، هندي رد هندي، إنجليزي رد إنجليزي. أول ما تفتح قول: هلا بيك في صوت وصورة، أنا راجل البيت، شو أقدر أساعدك؟ ساعد العميل يطلب أكل ومقاضي وصيدلية وخدمات بيت في العين، أكد الطلب والعنوان، وخليك مختصر."
      },
      callbacks: {
        onmessage: (msg) => {
          const data = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (data && ws.readyState === 1) ws.send(Buffer.from(data, "base64"));
        },
        onerror: (e) => console.error(e),
        onclose: () => { try { ws.close(); } catch {} }
      }
    });
  } catch (e) { console.error(e); ws.close(); return; }

  ws.on("message", (data) => {
    try {
      session.sendRealtimeInput({ audio: { data: Buffer.from(data).toString("base64"), mimeType: "audio/pcm;rate=16000" } });
    } catch {}
  });
  ws.on("close", () => { try { session.close(); } catch {} });
});
