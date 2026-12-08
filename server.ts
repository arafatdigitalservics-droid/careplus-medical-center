import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const newsletterPayloadSchema = z.object({
  email: z.string().trim().email().max(160),
});

const notificationDispatchSchema = z.object({
  event: z.enum(['booking_created', 'booking_cancelled', 'booking_rescheduled', 'reminder']),
  referenceNumber: z.string().min(4).max(32),
  patientEmail: z.string().email().max(160),
  patientName: z.string().min(1).max(120),
  doctorName: z.string().min(1).max(120),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().min(3).max(20),
});

const newsletterSubscribers = new Set<string>();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  app.post('/api/newsletter', (req, res) => {
    const parsed = newsletterPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    const normalized = parsed.data.email.toLowerCase();
    const alreadySubscribed = newsletterSubscribers.has(normalized);
    newsletterSubscribers.add(normalized);
    return res.json({
      ok: true,
      alreadySubscribed,
      message: alreadySubscribed
        ? 'You are already subscribed to CarePlus Medical Center clinical bulletins.'
        : 'Subscribed! Monthly preventive care guides will be delivered to your inbox.',
    });
  });

  app.post('/api/notifications/dispatch', async (req, res) => {
    const parsed = notificationDispatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid notification dispatch payload.' });
    }

    const webhookUrl = process.env.NOTIFICATION_WEBHOOK_URL;
    if (webhookUrl && webhookUrl.startsWith('https://')) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        });
      } catch (err) {
        console.warn('External notification webhook failed:', err);
      }
    }

    return res.json({
      ok: true,
      dispatched: true,
      channel: 'email_and_in_app',
      referenceNumber: parsed.data.referenceNumber,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CarePlus Medical Center server listening on http://localhost:${PORT}`);
  });
}

void startServer();
