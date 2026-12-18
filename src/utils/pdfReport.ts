import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AnalysisMetrics, AnalysisRecord } from '../types/analysis.ts';
import { formatAnalysisDate, slugify } from './analytics.ts';

function pdfSafe(input: string): string {
  return (input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B2/g, '^2')
    .replace(/\u00B3/g, '^3')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const internal = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return internal.lastAutoTable?.finalY ?? fallback;
}

const COLORS = {
  navy: [8, 16, 36] as [number, number, number],
  slateDark: [15, 23, 42] as [number, number, number],
  slateMuted: [71, 85, 105] as [number, number, number],
  slateLight: [241, 245, 249] as [number, number, number],
  border: [203, 213, 225] as [number, number, number],
  blue: [37, 99, 235] as [number, number, number],
  violet: [124, 58, 237] as [number, number, number],
  indigo: [79, 70, 229] as [number, number, number],
  sky: [2, 132, 199] as [number, number, number],
  amberBg: [254, 243, 199] as [number, number, number],
  amberText: [146, 64, 14] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

function ensureSpace(doc: jsPDF, currentY: number, needed: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + needed > pageHeight - 18) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawSectionHeading(doc: jsPDF, title: string, subtitle: string, y: number): number {
  const nextY = ensureSpace(doc, y, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...COLORS.slateDark);
  doc.text(pdfSafe(title), 14, nextY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.slateMuted);
  doc.text(pdfSafe(subtitle), 14, nextY + 5);

  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.3);
  doc.line(14, nextY + 7.5, 196, nextY + 7.5);
  return nextY + 12;
}

function drawHorizontalBarChart(
  doc: jsPDF,
  items: Array<{ label: string; value: number; suffix: string; color: [number, number, number] }>,
  startY: number
): number {
  if (items.length === 0) return startY;
  const maxVal = Math.max(...items.map((i) => i.value), 1);
  const labelWidth = 62;
  const barMaxWidth = 94;
  const rowHeight = 8.5;
  const totalHeight = items.length * rowHeight + 4;
  let y = ensureSpace(doc, startY, totalHeight);

  for (const item of items) {
    const label = pdfSafe(item.label.length > 34 ? `${item.label.slice(0, 31)}...` : item.label);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(label, 14, y + 4.5);

    // Track
    const barX = 14 + labelWidth;
    doc.setFillColor(...COLORS.slateLight);
    doc.roundedRect(barX, y + 0.8, barMaxWidth, 4.8, 1.2, 1.2, 'F');

    // Fill
    const fillW = Math.max(2, (item.value / maxVal) * barMaxWidth);
    doc.setFillColor(...item.color);
    doc.roundedRect(barX, y + 0.8, fillW, 4.8, 1.2, 1.2, 'F');

    // Value label
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(pdfSafe(item.suffix), barX + barMaxWidth + 3, y + 4.5);

    y += rowHeight;
  }

  return y + 4;
}

function drawYearColumnChart(
  doc: jsPDF,
  yearStats: AnalysisMetrics['yearStats'],
  startY: number
): number {
  if (yearStats.length === 0) return startY;
  const chartHeight = 36;
  const y = ensureSpace(doc, startY, chartHeight + 18);
  const chartLeft = 24;
  const chartWidth = 166;
  const baseY = y + chartHeight;
  const maxQ = Math.max(...yearStats.map((s) => s.questionCount), 1);

  // Axis lines
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.25);
  doc.line(chartLeft, y, chartLeft, baseY);
  doc.line(chartLeft, baseY, chartLeft + chartWidth, baseY);

  // Subtle horizontal gridlines
  for (let i = 1; i <= 3; i += 1) {
    const gy = baseY - (chartHeight / 3) * i;
    doc.setDrawColor(226, 232, 240);
    doc.line(chartLeft, gy, chartLeft + chartWidth, gy);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(String(Math.round((maxQ / 3) * i)), chartLeft - 3, gy + 2, { align: 'right' });
  }

  const slotW = chartWidth / yearStats.length;
  const barW = Math.min(22, slotW * 0.52);

  yearStats.forEach((stat, idx) => {
    const cx = chartLeft + slotW * idx + slotW / 2;
    const h = Math.max(2, (stat.questionCount / maxQ) * (chartHeight - 3));
    const bx = cx - barW / 2;
    const by = baseY - h;

    doc.setFillColor(...(idx % 2 === 0 ? COLORS.blue : COLORS.indigo));
    doc.roundedRect(bx, by, barW, h, 1.2, 1.2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(`${stat.questionCount} Qs`, cx, by - 1.8, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(String(stat.year), cx, baseY + 5, { align: 'center' });
  });

  return baseY + 12;
}

export function exportAnalysisPdf(record: AnalysisRecord, metrics: AnalysisMetrics): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // ---------------- Header Banner ----------------
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, pageWidth, 44, 'F');

  // Subtle accent gradient strip
  doc.setFillColor(...COLORS.blue);
  doc.rect(0, 44, pageWidth * 0.65, 1.6, 'F');
  doc.setFillColor(...COLORS.violet);
  doc.rect(pageWidth * 0.65, 44, pageWidth * 0.35, 1.6, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...COLORS.white);
  doc.text('EXAMINEX', 14, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(191, 219, 254);
  doc.text('AI-Powered Examination Pattern Analyzer  |  Analyze. Understand. Prepare Smarter.', 14, 23.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.white);
  const subjectLines = doc.splitTextToSize(pdfSafe(record.subject), 125);
  doc.text(subjectLines.slice(0, 2), 14, 32.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(203, 213, 225);
  doc.text(`Analysis Date: ${pdfSafe(formatAnalysisDate(record.createdAt))}`, pageWidth - 14, 17, { align: 'right' });
  doc.text(`Academic Years: ${pdfSafe(metrics.yearRangeLabel)}`, pageWidth - 14, 22.5, { align: 'right' });
  doc.text(`Dataset Type: ${record.isDemo ? 'DEMO DATA (Sample)' : 'User Submitted Papers'}`, pageWidth - 14, 28, {
    align: 'right',
  });

  let y = 52;

  // Demo Data Notice
  if (record.isDemo) {
    doc.setFillColor(...COLORS.amberBg);
    doc.setDrawColor(245, 158, 11);
    doc.setLineWidth(0.3);
    doc.roundedRect(14, y, 182, 10, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.amberText);
    doc.text(
      'DEMO DATA: This report was generated from built-in sample question papers for demonstration purposes.',
      18,
      y + 6.3
    );
    y += 15;
  }

  // ---------------- KPI Strip ----------------
  const kpis = [
    { label: 'Papers Analyzed', value: String(metrics.totalPapers) },
    { label: 'Questions Processed', value: String(metrics.totalQuestions) },
    { label: 'Unique Topics', value: String(metrics.uniqueTopics) },
    {
      label: 'Most Frequent Topic',
      value: metrics.mostFrequentTopic
        ? `${metrics.mostFrequentTopic.topic.slice(0, 20)}${metrics.mostFrequentTopic.topic.length > 20 ? '...' : ''} (${metrics.mostFrequentTopic.count})`
        : 'N/A',
    },
  ];

  const cardW = 43.2;
  const gap = 3;
  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * (cardW + gap);
    doc.setFillColor(...COLORS.slateLight);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, y, cardW, 18, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(pdfSafe(kpi.label), x + 3.5, y + 6.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(idx === 3 ? 9 : 14);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(pdfSafe(kpi.value), x + 3.5, y + 13.8);
  });
  y += 26;

  // ---------------- Top 5 Topics ----------------
  y = drawSectionHeading(
    doc,
    'Top 5 Frequently Tested Topics',
    'Calculated deterministically from all unique extracted questions.',
    y
  );

  const barPalette: Array<[number, number, number]> = [
    COLORS.blue,
    COLORS.indigo,
    COLORS.violet,
    COLORS.sky,
    [59, 130, 246],
  ];

  y = drawHorizontalBarChart(
    doc,
    metrics.top5Topics.map((t, idx) => ({
      label: t.topic,
      value: t.count,
      suffix: `${t.count} (${t.percentage}%)`,
      color: barPalette[idx % barPalette.length],
    })),
    y
  );

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Rank', 'Topic', 'Chapter', 'Questions', 'Share', 'Years Appeared']],
    body: metrics.top5Topics.map((t, idx) => [
      `#${idx + 1}`,
      pdfSafe(t.topic),
      pdfSafe(t.chapter),
      String(t.count),
      `${t.percentage}%`,
      t.years.join(', '),
    ]),
    theme: 'grid',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 8.2, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.2, textColor: COLORS.slateDark },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      3: { halign: 'right', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 18 },
      5: { cellWidth: 34 },
    },
  });
  y = getLastTableY(doc, y + 30) + 10;

  // ---------------- Chapter-wise Frequency ----------------
  y = drawSectionHeading(
    doc,
    'Chapter-Wise Frequency Distribution',
    'Total question volume and topic breadth grouped by syllabus chapter.',
    y
  );

  y = drawHorizontalBarChart(
    doc,
    metrics.chapterStats.slice(0, 8).map((c, idx) => ({
      label: c.chapter,
      value: c.count,
      suffix: `${c.count} (${c.percentage}%)`,
      color: idx % 2 === 0 ? COLORS.violet : COLORS.blue,
    })),
    y
  );

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Chapter', 'Questions', 'Share', 'Unique Topics', 'Years']],
    body: metrics.chapterStats.map((c) => [
      pdfSafe(c.chapter),
      String(c.count),
      `${c.percentage}%`,
      String(c.uniqueTopics),
      c.years.join(', '),
    ]),
    theme: 'grid',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 8.2, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.2, textColor: COLORS.slateDark },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      1: { halign: 'right', cellWidth: 22 },
      2: { halign: 'right', cellWidth: 20 },
      3: { halign: 'right', cellWidth: 26 },
      4: { cellWidth: 38 },
    },
  });
  y = getLastTableY(doc, y + 30) + 10;

  // ---------------- Year-wise Comparison ----------------
  y = drawSectionHeading(
    doc,
    'Year-Wise Comparison',
    'Question distribution across academic years and cross-year topic coverage.',
    y
  );

  y = drawYearColumnChart(doc, metrics.yearStats, y);

  if (metrics.years.length >= 2) {
    const summaryRows = [
      [
        'Repeated Across Years',
        metrics.yearComparison.repeatedAcrossYears.map((t) => `${t.topic} (${t.years.length} yrs)`).join(', ') || 'None',
      ],
      [
        `Newly Appearing (${metrics.yearComparison.latestYear})`,
        metrics.yearComparison.newlyAppearing.map((t) => t.topic).join(', ') || 'None',
      ],
      [
        'Not Appeared Recently',
        metrics.yearComparison.notAppearedRecently.map((t) => `${t.topic} (last ${t.lastSeenYear})`).join(', ') || 'None',
      ],
    ];

    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Pattern Category', 'Topics']],
      body: summaryRows.map(([k, v]) => [pdfSafe(k), pdfSafe(v)]),
      theme: 'grid',
      headStyles: { fillColor: COLORS.indigo, textColor: COLORS.white, fontSize: 8.2, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, textColor: COLORS.slateDark },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 48 } },
    });
    y = getLastTableY(doc, y + 25) + 8;

    const displayYears = metrics.years.slice(-6);
    autoTable(doc, {
      startY: ensureSpace(doc, y, 30),
      margin: { left: 14, right: 14 },
      head: [['Topic', ...displayYears.map(String), 'Total', 'Pattern']],
      body: metrics.yearComparison.topicYearMatrix.slice(0, 18).map((row) => [
        pdfSafe(row.topic),
        ...displayYears.map((yr) => (row.countsByYear[yr] ? String(row.countsByYear[yr]) : '-')),
        String(row.total),
        pdfSafe(row.status),
      ]),
      theme: 'grid',
      headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.6, textColor: COLORS.slateDark },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 62 },
        [displayYears.length + 1]: { halign: 'right', fontStyle: 'bold' },
      },
    });
    y = getLastTableY(doc, y + 30) + 10;
  }

  // ---------------- AI-Generated Examination Insights ----------------
  y = drawSectionHeading(
    doc,
    'AI-Generated Examination Insights',
    'Grounded strictly in observed historical counts from the submitted papers.',
    y
  );

  const summaryLines = doc.splitTextToSize(pdfSafe(record.insights.executiveSummary), 182);
  y = ensureSpace(doc, y, summaryLines.length * 4.5 + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(...COLORS.slateDark);
  doc.text(summaryLines, 14, y);
  y += summaryLines.length * 4.5 + 6;

  // Revision priorities table
  if (record.insights.revisionPriorities.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Priority', 'Study Area', 'Rationale']],
      body: record.insights.revisionPriorities.map((r) => [
        pdfSafe(r.priority),
        pdfSafe(r.area),
        pdfSafe(r.rationale),
      ]),
      theme: 'grid',
      headStyles: { fillColor: COLORS.violet, textColor: COLORS.white, fontSize: 8.2, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, textColor: COLORS.slateDark },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 26, fontStyle: 'bold' },
        1: { cellWidth: 50, fontStyle: 'bold' },
      },
    });
    y = getLastTableY(doc, y + 25) + 8;
  }

  // Repeated patterns table
  if (record.insights.repeatedPatterns.length > 0) {
    autoTable(doc, {
      startY: ensureSpace(doc, y, 25),
      margin: { left: 14, right: 14 },
      head: [['Repeated Question Pattern', 'Count', 'Observation']],
      body: record.insights.repeatedPatterns.map((p) => [
        pdfSafe(p.pattern),
        String(p.occurrences),
        pdfSafe(p.explanation),
      ]),
      theme: 'grid',
      headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 8.2, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, textColor: COLORS.slateDark },
      columnStyles: {
        0: { cellWidth: 56, fontStyle: 'bold' },
        1: { halign: 'right', cellWidth: 16 },
      },
    });
    y = getLastTableY(doc, y + 25) + 8;
  }

  // Historical vs Probability Disclaimer Box
  const noteLines = doc.splitTextToSize(pdfSafe(record.insights.historicalVsProbabilityNote), 174);
  const boxH = noteLines.length * 4.2 + 12;
  y = ensureSpace(doc, y, boxH + 6);
  doc.setFillColor(...COLORS.slateLight);
  doc.setDrawColor(...COLORS.blue);
  doc.setLineWidth(0.35);
  doc.roundedRect(14, y, 182, boxH, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.blue);
  doc.text('Historical Frequency vs. Future Examination Probability', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.slateDark);
  doc.text(noteLines, 18, y + 11);
  y += boxH + 10;

  // ---------------- Appendix: Processed Question Index ----------------
  doc.addPage();
  y = drawSectionHeading(
    doc,
    'Processed Question Index',
    `Complete listing of ${record.questions.length} analyzed questions (${record.duplicatesRemoved} within-paper duplicate(s) removed).`,
    18
  );

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Year', 'No.', 'Topic / Chapter', 'Question', 'Conf.']],
    body: [...record.questions]
      .sort((a, b) => b.year - a.year || a.questionNumber.localeCompare(b.questionNumber))
      .map((q) => [
        String(q.year),
        pdfSafe(q.questionNumber),
        pdfSafe(`${q.topic}\n(${q.chapter})`),
        pdfSafe(q.originalText),
        `${Math.round(q.confidence * 100)}%`,
      ]),
    theme: 'grid',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.8, fontStyle: 'bold' },
    bodyStyles: { fontSize: 7.4, textColor: COLORS.slateDark, valign: 'top' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 14 },
      2: { cellWidth: 38 },
      4: { cellWidth: 14, halign: 'right' },
    },
  });

  // ---------------- Footers ----------------
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    const ph = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.2);
    doc.line(14, ph - 12, pageWidth - 14, ph - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(
      `EXAMINEX Report - ${pdfSafe(record.subject)}${record.isDemo ? ' [DEMO DATA]' : ''}`,
      14,
      ph - 7.5
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - 14, ph - 7.5, { align: 'right' });
  }

  const fileSlug = slugify(record.subject) || 'analysis';
  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`EXAMINEX-${fileSlug}-${dateStamp}.pdf`);
}
