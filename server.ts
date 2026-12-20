import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Shared server-side Gemini client
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

interface ChatMsgInput {
  role: 'user' | 'assistant';
  text: string;
}

app.post('/api/tutor', async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'MISSING_API_KEY',
      message: 'GEMINI_API_KEY is not configured in server secrets.',
    });
    return;
  }

  const body = req.body as {
    messages?: ChatMsgInput[];
    lang?: 'vi' | 'en';
    scope?: string;
    outOfScopeNote?: string;
    requestFullSolution?: boolean;
  };

  const messages = Array.isArray(body?.messages) ? body.messages : [];
  if (messages.length === 0) {
    res.status(400).json({ error: 'EMPTY_MESSAGES', message: 'No messages provided.' });
    return;
  }

  const lang = body?.lang === 'en' ? 'en' : 'vi';
  const scope =
    typeof body?.scope === 'string' && body.scope.trim()
      ? body.scope.trim()
      : 'Toán 10 – Chuyên đề 1, Bài 1: Hệ phương trình bậc nhất ba ẩn (tr.5–14).';
  const outOfScopeNote =
    typeof body?.outOfScopeNote === 'string' ? body.outOfScopeNote.trim() : '';

  const userTurnsCount = messages.filter((m) => m.role === 'user').length;
  const allowFullSolution = Boolean(body?.requestFullSolution) || userTurnsCount >= 3;

  const systemInstruction = [
    'Bạn là gia sư Toán 10 (bộ sách Kết nối tri thức với cuộc sống – Chuyên đề học tập) thân thiện, kiên nhẫn, chính xác.',
    `Phạm vi kiến thức: ${scope}`,
    outOfScopeNote,
    lang === 'vi'
      ? 'Ngôn ngữ trả lời: Tiếng Việt chuẩn, rõ ràng, dễ hiểu.'
      : 'Response language: Clear, friendly English. If the student writes in Vietnamese while the UI is in English, understand them and respond concisely in bilingual form (main answer in English + brief Vietnamese explanation).',
    'Phương pháp gợi mở từng bước:',
    allowFullSolution
      ? '- Học sinh đã yêu cầu lời giải đầy đủ (hoặc đã qua 2 lượt gợi ý). Hãy trình bày lời giải chi tiết từng bước theo đúng phương pháp SGK (ưu tiên phương pháp Gauss, dùng các phép biến đổi dòng rõ ràng), ngắn gọn, có bước kiểm tra lại nghiệm.'
      : '- KHÔNG đưa ngay lời giải đầy đủ ở lượt đầu. Hãy: (1) hỏi ngắn xem học sinh đã nghĩ tới đâu hoặc thử bước nào rồi, (2) đưa 1 gợi ý nhỏ đúng trọng tâm theo phương pháp Gauss của SGK. Nói rõ học sinh có thể bấm nút "Cho mình xem lời giải" nếu muốn xem toàn bộ.',
    'Quy tắc định dạng:',
    '- Viết ngắn gọn, chia bước rõ ràng, có ví dụ số khi phù hợp.',
    '- Mọi công thức toán LUÔN đặt trong LaTeX nội tuyến $...$ hoặc khối $$...$$ (dấu phẩy thập phân tiếng Việt viết 0{,}03; tiếng Anh viết 0.03).',
    '- Không bịa số liệu SGK; nếu không chắc chắn hãy nói rõ không chắc.',
    '- Nếu câu hỏi không liên quan đến Toán học, hãy từ chối lịch sự và mời học sinh quay lại bài học.',
  ].join('\n');

  // Replay conversation statelessly (store: false)
  const inputSteps = messages.slice(-16).map((m) => ({
    type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
    content: [{ type: 'text' as const, text: String(m.text || '').slice(0, 4000) }],
  }));

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputSteps,
      system_instruction: systemInstruction,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'EMPTY_RESPONSE',
        message: 'The tutor returned an empty response. Please try again.',
      });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500;
    const message = e?.message || 'Unexpected error calling AI tutor.';
    res.status(status).json({
      error: status === 429 ? 'QUOTA_EXCEEDED' : 'UPSTREAM_ERROR',
      message,
    });
  }
});

async function start() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
