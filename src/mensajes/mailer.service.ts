import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);

  async enviar(opts: { to: string; subject: string; html: string; attachments?: Array<{ filename: string; content: Buffer }> }) {
    const mode = process.env.MAIL_TRANSPORT || 'json';
    if (mode === 'json' || !process.env.MAIL_HOST) {
      this.logger.log(`[MAIL_SIMULADO] Para: ${opts.to} | Asunto: ${opts.subject}`);
      return { ok: true, simulated: true };
    }
    const transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT || 587),
      secure: Number(process.env.MAIL_PORT || 587) === 465,
      auth: process.env.MAIL_USER ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } : undefined,
    });
    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.MAIL_USER,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      attachments: opts.attachments,
    });
    return { ok: true, simulated: false };
  }
}
