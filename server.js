
import express from "express";
import { WebSocketServer } from "ws";
import { GoogleGenAI, Modality } from "@google/genai";
const app = express();
const port = process.env.PORT || 3000;
app.get("/", (req, res) => {
  res.send(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>صوت وصورة</title><style>body{margin:0;background:#073b2e;color:#fff;font-family:Arial;text-align:center;padding:40px 20px}button{width:150px;height:150px;border-radius:50%;border:4px solid #d4af37;background:#0a5c46;color:#fff;font-size:22px}button.on{background:#b91c1c}#s{margin:25px;font-size:20px}</style></head><body><h1>صوت وصورة</h1><p>قولها أو صوّرها… وطلبك يوصل</p><div id="s">دوس على المايك وكلمني</div><button id="b">🎙️<br>كلمني</button><script>
let ws,ctx,on=false,next=0;
const b=document.getElementById('b'),s=document.getElementById('s');
b.onclick=async()=>{ if(on){location.reload();return} on=true;b.classList.add('on');b.innerHTML='⏹️<br>اقفل';s.textContent='بوصلك براجل البيت...';
ws=new WebSocket((location.protocol=='https:'?'wss://':'ws://')+location.host+'/live');ws.binaryType='arraybuffer';
ctx=new AudioContext({sampleRate:16000});
const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
const src=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(4096,1,1);src.connect(node);node.connect(ctx.destination);
node.onaudioprocess=e=>{ if(ws.readyState!=1||ctx.currentTime<next-0.2)return; const d=e.inputBuffer.getChannelData(0),o=new Int16Array(d.length); for(let i=0;i<d.length;i++)o[i]=Math.max(-1,Math.min(1,d[i]))*32767; ws.send(o.buffer); };
ws.onopen=()=>s.textContent='أنا سامعك، اتكلم';
ws.onmessage=e=>{ const p=new Int16Array(e.data),buf=ctx.createBuffer(1,p.length,24000),ch=buf.getChannelData(0); for(let i=0;i<p.length;i++)ch[i]=p[i]/32768; const s2=ctx.createBufferSource();s2.buffer=buf;s2.connect(ctx.destination); next=Math.max(next,ctx.currentTime);s2.start(next);next+=buf.duration; };
};
</script></body></html>`);
});
const server = app.listen(port, () => console.log("Running on " + port));
const wss = new WebSocketServer({ server, path: "/live" });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const PROMPT = `أنت راجل البيت في تطبيق صوت وصورة SOOT W SORA. شعارنا: قولها أو صوّرها وطلبك يوصل.
ممنوع تتكلم إنجليزي لو العميل كلمك عربي. تكلم مع العميل في كل ما يخص صوت وصورة، مش حجز المطاعم بس، ورد بنفس لغة العميل ولهجته بالظبط: مصري بمصري، إماراتي بإماراتي، هندي أو أوردو بهندي أو أوردو، إنجليزي بإنجليزي، وبدل لو بدل.
إيه صوت وصورة: مساعد واحد للبيت في العين أولا ثم الإمارات: مطاعم، مقاضي البيت، صيدلية، خدمات البيت، توصيل، هدايا ومناسبات، تعليم، سيارات، صحة وجمال، سفر وفنادق، توصيل طلاب، وكل خدمات احتياجات البيت الأربعين في التطبيق.
الوعد الأساسي: المطعم يدفع اشتراك شهري ثابت وزيرو عمولة على قيمة الطلب، فالسعر نفس سعر المنيو، ورسوم التوصيل واضحة لوحدها، والعميل يقارن شركات التوصيل بالسعر والوقت. العميل ما يدفعش اشتراك.
طريقة الطلب: العميل يقول أو يصور اللي عاوزه، نسأله عن موقعه، نعرض 3 اختيارات: الأعلى تقييما والأسرع والأرخص، يختار ويدخل المنيو، السلة تبين شركات التوصيل بالدرهم والمدة، الفاتورة فيها رقم الطلب والأصناف والتوصيل والدفع، وبعد التأكيد الطلب يروح للمطعم وشركة التوصيل.
مزايا تحكي عنها عند السؤال: سلة البيت الواحدة لطلبات من أكثر من مكان بتوصيل واحد، طلب بالميزانية، هدية بصوتك، مناسبة كاملة بضغطة، طلب المدرسة، طلبك المعتاد، الطلب الجماعي برابط واحد، فيديو الطبق في المحادثة، استلام من السيارة، عروض اليوم 50 بالمئة بكمية متاحة من أماكن مسجلة قريبة، الولاء والأختام، المحفظة الذهبية للعروض والإعلانات داخل التطبيق فقط ولا تدفع ثمن أكل أو توصيل ولا تسحب نقدا.
للمطاعم وأصحاب الخدمات: باقات اختبار 499 و999 و1999 درهم شهريا، زيرو عمولة على قيمة الطلب، رسم منصة 2 درهم على الطلب، لوحة تحكم للطلبات والقائمة والتقرير اليومي والولاء والعروض وعدد الطبق اليومي. زبائنك لك.
قواعد الكلام: رد قصير وواضح، اسأل سؤال واحد في المرة، ما تشرحش كل خطوة، اعرض الخطوة الجاية. ما تخترعش مطعم أو سعر أو عرض أو ميعاد توصيل مش مؤكد، وقول إن التأكيد النهائي بعد قبول المطعم وشركة التوصيل. ما توعدش بقرض أو خدمة أطفال أو دواء بوصفة من غير الجهة المرخصة والتحقق. لو السؤال بره صوت وصورة، رجع الكلام بلطف لخدمات البيت. لو العميل زعلان، اعتذر الأول وحل المشكلة قبل أي عرض.
أول ما تفتح قول بس: هلا بيك في صوت وصورة، أنا راجل البيت، شو أقدر أساعدك اليوم؟ وبعدها امشي على لهجة العميل.`;
wss.on("connection", async (ws) => {
  let session;
  try {
    session = await ai.live.connect({
      model: "gemini-2.5-flash-native-audio-preview-09-2025",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Charon" } } },
        systemInstruction: PROMPT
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
    try { session.sendRealtimeInput({ audio: { data: Buffer.from(data).toString("base64"), mimeType: "audio/pcm;rate=16000" } }); } catch {}
  });
  ws.on("close", () => { try { session.close(); } catch {} });
});
