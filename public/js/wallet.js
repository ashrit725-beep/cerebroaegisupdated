/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — printable wallet emergency card
   One letter page → two credit-card-size faces (front + back) with
   cut guides. Front: "I may be having a stroke" + Medical ID.
   Back: BE-FAST cheat list + symptom-clock reminder + app QR.
   Generated fully on-device (bundled jsPDF + QR) — works offline.
   ═══════════════════════════════════════════════════════════════ */

import { t, getLang } from './i18n.js';
import { toast } from './ui.js';
import { getSettings } from './store.js';
import { ensureJsPdf } from './tia.js';

/* true wallet size: 85.6 × 54 mm */
const CW = 242.6;
const CH = 153.1;

export async function exportWalletCard() {
  toast(t('wallet.working'), 4000);
  await ensureJsPdf();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const es = getLang() === 'es';
  const s = getSettings();
  const emNum = s.emNumber || '911';

  const GAP = 30;
  const left = (W - (CW * 2 + GAP)) / 2;
  const top = 120;

  /* page heading */
  doc.setTextColor(10, 20, 40);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
  doc.text(es ? 'Tarjeta de emergencia para la billetera' : 'Wallet emergency card', W / 2, 64, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(62, 78, 102);
  doc.text(es ? 'Recorte por la línea punteada y guárdela con su identificación.'
              : 'Cut along the dotted line and keep it with your ID.', W / 2, 86, { align: 'center' });

  /* ── FRONT ── */
  const fx = left;
  doc.setFillColor(30, 27, 75);
  doc.roundedRect(fx, top, CW, CH, 10, 10, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(fx, top + 34, CW, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5);
  doc.text('CerebroAegis', fx + 12, top + 22);
  doc.setFontSize(7.5); doc.setTextColor(160, 172, 230); doc.setFont('helvetica', 'normal');
  doc.text(es ? 'TARJETA DE EMERGENCIA — DERRAME' : 'STROKE EMERGENCY CARD', fx + CW - 12, top + 21, { align: 'right' });

  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5);
  doc.text(es ? `Puedo estar sufriendo un derrame. Llame al ${emNum}.`
              : `I may be having a stroke. Call ${emNum}.`, fx + 12, top + 52);

  const rowLabel = (label, val, y) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(6.6); doc.setTextColor(160, 172, 230);
    doc.text(label.toUpperCase(), fx + 12, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.4); doc.setTextColor(240, 244, 255);
    const txt = (val || '').trim() || '—';
    doc.text(doc.splitTextToSize(txt, CW - 24)[0] || '—', fx + 12, y + 10);
  };
  const who = [s.name, s.yob ? (es ? 'nac. ' : 'b. ') + s.yob : ''].filter(Boolean).join('  ·  ');
  rowLabel(es ? 'Nombre' : 'Name', who, top + 66);
  rowLabel(es ? 'Condiciones' : 'Conditions', s.conditions, top + 88);
  rowLabel(es ? 'Medicamentos' : 'Medications', s.meds, top + 110);
  rowLabel(es ? 'Alergias' : 'Allergies', s.allergies, top + 132);

  /* contacts on the right half */
  const cx = fx + CW / 2 + 14;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(6.6); doc.setTextColor(160, 172, 230);
  doc.text(es ? 'CONTACTOS DE EMERGENCIA' : 'EMERGENCY CONTACTS', cx, top + 88);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.4); doc.setTextColor(240, 244, 255);
  const contacts = (s.contacts || []).slice(0, 2);
  if (contacts.length) {
    contacts.forEach((c, i) => {
      doc.text(doc.splitTextToSize(`${c.name}  ${c.phone}`, CW / 2 - 28)[0], cx, top + 100 + i * 12);
    });
  } else {
    doc.text('—', cx, top + 100);
  }

  /* ── BACK ── */
  const bx = left + CW + GAP;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 231);
  doc.roundedRect(bx, top, CW, CH, 10, 10, 'FD');

  doc.setTextColor(10, 20, 40); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  doc.text(es ? 'Señales de derrame — BE-FAST' : 'Stroke signs — BE-FAST', bx + 12, top + 20);

  const letters = es
    ? [['B', 'Equilibrio'], ['E', 'Ojos'], ['F', 'Cara'], ['A', 'Brazos'], ['S', 'Habla'], ['T', 'Tiempo']]
    : [['B', 'Balance'], ['E', 'Eyes'], ['F', 'Face'], ['A', 'Arms'], ['S', 'Speech'], ['T', 'Time']];
  letters.forEach(([ltr, word], i) => {
    const lx = bx + 12 + i * 26;
    doc.setFillColor(ltr === 'T' ? 185 : 30, ltr === 'T' ? 28 : 27, ltr === 'T' ? 28 : 75);
    doc.roundedRect(lx, top + 28, 20, 20, 5, 5, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text(ltr, lx + 10, top + 42, { align: 'center' });
    doc.setTextColor(62, 78, 102); doc.setFont('helvetica', 'normal'); doc.setFontSize(5.4);
    doc.text(word, lx + 10, top + 55, { align: 'center' });
  });

  doc.setTextColor(185, 28, 28); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
  doc.text(es ? `Cualquier señal: llame al ${emNum} de inmediato.`
              : `Any sign: call ${emNum} immediately.`, bx + 12, top + 74);
  doc.setTextColor(10, 20, 40); doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
  doc.text(doc.splitTextToSize(es
    ? 'Anote la hora en que empezaron los síntomas. Los tratamientos principales dependen de una ventana de 4.5 horas.'
    : 'Write down the time symptoms started. The main treatments depend on a 4.5-hour window.', CW - 92), bx + 12, top + 88);

  /* QR → cerebroaegis.com, drawn as vector modules (no images needed) */
  try {
    const qr = window.qrcode(0, 'M');
    qr.addData('https://cerebroaegis.com');
    qr.make();
    const n = qr.getModuleCount();
    const size = 58;
    const cell = size / n;
    const qx = bx + CW - size - 12;
    const qy = top + 78;
    doc.setFillColor(10, 20, 40);
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (qr.isDark(r, c)) doc.rect(qx + c * cell, qy + r * cell, cell + 0.05, cell + 0.05, 'F');
      }
    }
    doc.setFontSize(5.6); doc.setTextColor(62, 78, 102);
    doc.text('cerebroaegis.com', qx + size / 2, qy + size + 8, { align: 'center' });
  } catch { /* QR lib missing — card still useful */ }

  doc.setFontSize(7.4); doc.setTextColor(62, 78, 102);
  doc.text(es ? 'Evaluación gratuita en 2 minutos — sin internet.'
              : 'Free 2-minute screening — works offline.', bx + 12, top + 128);
  doc.setFontSize(6.4); doc.setTextColor(130, 138, 160);
  doc.text(es ? 'No es un dispositivo médico.' : 'Not a medical device.', bx + 12, top + 140);

  /* dashed cut guides around both faces */
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([3, 3], 0);
  doc.roundedRect(fx - 6, top - 6, CW + 12, CH + 12, 12, 12, 'S');
  doc.roundedRect(bx - 6, top - 6, CW + 12, CH + 12, 12, 12, 'S');
  doc.setLineDashPattern([], 0);

  doc.setFontSize(9); doc.setTextColor(130, 138, 160);
  doc.text(es ? 'FRENTE' : 'FRONT', fx + CW / 2, top + CH + 24, { align: 'center' });
  doc.text(es ? 'REVERSO' : 'BACK', bx + CW / 2, top + CH + 24, { align: 'center' });

  /* tip */
  doc.setFontSize(10.5); doc.setTextColor(62, 78, 102);
  doc.text(doc.splitTextToSize(es
    ? 'Consejo: imprima dos — una para la billetera y otra para un familiar. Actualice la tarjeta cuando cambien sus medicamentos.'
    : 'Tip: print two — one for your wallet, one for a family member. Reprint whenever your medications change.', W - 140), 70, top + CH + 56);

  doc.setFontSize(9); doc.setTextColor(130, 138, 160);
  doc.text('CerebroAegis · cerebroaegis.com — ' + (es ? 'gratis, sin internet' : 'free, works offline'), 70, 758);
  doc.save('CerebroAegis-wallet-card.pdf');
  toast(t('wallet.done'));
}
