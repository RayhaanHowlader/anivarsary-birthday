const express = require("express");
const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
const puppeteer = require("puppeteer");

dotenv.config();

const app = express();
app.use(express.json({ limit: "10mb" }));
app.use((_, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  next();
});

const requiredEnv = ["EMAIL_HOST", "EMAIL_PORT", "EMAIL_USER", "EMAIL_PASS", "FROM_EMAIL"];
requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`[email-server] Missing env var ${key}`);
  }
});

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 587),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

app.post("/send-email", async (req, res) => {
  try {
    const { to, subject, html, images } = req.body;
    if (!to || !subject || !html) {
      return res.status(400).json({ error: "to, subject, html are required" });
    }

    const attachments =
      Array.isArray(images) && images.length > 0
        ? images.map((dataUrl, idx) => ({
            filename: `card-${idx + 1}.png`,
            content: Buffer.from(dataUrl.split(",")[1], "base64"),
            cid: `card-${idx + 1}@inline`,
          }))
        : [];

    const inlineHtml =
      attachments.length > 0
        ? `${html}<br/>${attachments
            .map((att) => `<img src="cid:${att.cid}" style="max-width: 100%; display: block; margin-bottom: 12px;" />`)
            .join("")}`
        : html;

    await transporter.sendMail({
      from: process.env.FROM_EMAIL || process.env.EMAIL_USER,
      to,
      subject,
      html: inlineHtml,
      attachments,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("[email-server] send-email failed", err);
    res.status(500).json({ error: "Failed to send email" });
  }
});

app.post("/send-email-pdf", async (req, res) => {
  let browser;
  try {
    const { to, subject, images } = req.body;
    if (!to || !subject || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({ error: "to, subject, images[] are required" });
    }

    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();
    const imageHtml = images
      .map(
        (src) =>
          `<div style="page-break-after: always; text-align:center;"><img src="${src}" style="width:100%; height:auto;"/></div>`
      )
      .join("");
    await page.setContent(`<html><body style="margin:0;padding:0;">${imageHtml}</body></html>`, {
      waitUntil: "networkidle0",
    });
    const pdfBuffer = await page.pdf({ printBackground: true });

    const inlineHtml = images
      .map((src) => `<img src="${src}" style="max-width:100%; display:block; margin-bottom:12px;" />`)
      .join("");

    await transporter.sendMail({
      from: process.env.FROM_EMAIL || process.env.EMAIL_USER,
      to,
      subject,
      html: `<p>Please find the generated cards below.</p>${inlineHtml}`,
      attachments: [
        {
          filename: "cards.pdf",
          content: pdfBuffer,
        },
      ],
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("[email-server] send-email-pdf failed", err);
    res.status(500).json({ error: "Failed to send PDF email" });
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`[email-server] listening on http://localhost:${port}`);
});

